import { registerSchema, validate } from '@hyperjump/json-schema/draft-2020-12';
import { BASIC } from '@hyperjump/json-schema/experimental';
import config from './config.json';
import get from 'lodash/get';

const BASE_URI = 'schema://poc';
const GLOBAL_URI = 'schema://poc/global';

const initializeSchemas = () => {
    try {
        // 1. Full Schema
        registerSchema({
            $id: BASE_URI,
            $schema: 'https://json-schema.org/draft/2020-12/schema',
            ...config.validationRules,
            type: 'object'
        }, BASE_URI);

        // 2. Global-only Schema
        const globalRules = { ...config.validationRules };
        delete globalRules.properties;
        registerSchema({
            $id: GLOBAL_URI,
            $schema: 'https://json-schema.org/draft/2020-12/schema',
            ...globalRules,
            type: 'object'
        }, GLOBAL_URI);

        // 3. Leaf Schemas
        config.propertySpec.forEach(path => {
            const segments = path.split('.');
            let currentProperties = config.validationRules.properties;
            let currentRequired = config.validationRules.required || [];
            let fieldSchema = null;

            for (let i = 0; i < segments.length; i++) {
                if (!currentProperties) break;
                const seg = segments[i];
                
                const found = currentProperties[seg] || (currentProperties.anyOf && currentProperties.anyOf.find(s => s.properties && s.properties[seg])?.properties?.[seg]);
                
                if (i === segments.length - 1 && found) {
                    fieldSchema = { ...found };
                    // If field is required by its parent, and it's a string, enforce minLength: 1
                    if (currentRequired.includes(seg) && fieldSchema.type === 'string') {
                        fieldSchema.minLength = 1;
                    }
                }
                
                currentRequired = found?.required || [];
                currentProperties = found?.properties;
            }

            if (fieldSchema) {
                registerSchema({
                    $id: `${BASE_URI}/${path}`,
                    $schema: 'https://json-schema.org/draft/2020-12/schema',
                    ...fieldSchema
                }, `${BASE_URI}/${path}`);
            }
        });
    } catch (e) {}
};

initializeSchemas();

const pointerToPath = (pointer) => {
    return pointer.replace(/^\//, '').replace(/\//g, '.');
};

export const useValidation = () => {
    
    const validateForm = async (data) => {
        try {
            const output = await validate(BASE_URI, data, BASIC);
            const errorMap = {};
            
            if (!output.valid) {
                output.errors.forEach(err => {
                    const path = pointerToPath(err.instanceLocation);
                    // Map required errors to missing fields
                    if (err.keyword === 'https://json-schema.org/draft/2020-12/vocab/validation#required') {
                        // The error object in BASIC format sometimes has the missing property in 'error' text
                        // or we can just rely on the leaf validation for missing strings.
                        // For root-level requiredness, instanceLocation is ""
                    }
                    if (path && err.error) {
                        errorMap[path] = errorMap[path] || err.error;
                    }
                });
            }
            return errorMap;
        } catch (e) {
            console.error('validateForm error', e);
            return {};
        }
    };

    const validateField = async (path, data) => {
        const errorMap = {};
        
        // 1. Global rules pass (allOf, conditionals)
        try {
            const globalOutput = await validate(GLOBAL_URI, data, BASIC);
            if (!globalOutput.valid) {
                globalOutput.errors.forEach(err => {
                    const errPath = pointerToPath(err.instanceLocation);
                    if (errPath) errorMap[errPath] = err.error;
                });
            }
        } catch (e) {}

        // 2. Leaf pass (type, format, length)
        try {
            const value = get(data, path);
            const leafUri = `${BASE_URI}/${path}`;
            const leafOutput = await validate(leafUri, value, BASIC);
            
            if (!leafOutput.valid) {
                errorMap[path] = leafOutput.errors[0]?.error || 'Invalid value';
            } else if (!errorMap[path]) {
                errorMap[path] = null;
            }
        } catch (e) {
            // If leaf schema not registered, check required manually for safety
            const rootRequired = config.validationRules.required || [];
            if (!get(data, path) && rootRequired.includes(path)) {
                errorMap[path] = 'This field is required';
            }
        }

        return errorMap;
    };

    return { validateForm, validateField };
};
