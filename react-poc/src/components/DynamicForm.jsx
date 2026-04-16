import React from 'react';
import { useSelector, useDispatch } from 'react-redux';
import config from '../config.json';
import FieldRenderer from './FieldRenderer';
import { updateField, setErrors, submitForm } from '../formSlice';
import { useValidation } from '../useValidation';
import set from 'lodash/set';
import cloneDeep from 'lodash/cloneDeep';
import './DynamicForm.css';

const DynamicForm = () => {
  const formData = useSelector((state) => state.form.data);
  const errors = useSelector((state) => state.form.errors);
  const dispatch = useDispatch();
  const { validateField, validateForm } = useValidation();

  const handleFieldChange = async (path, value) => {
    // 1. Redux Update
    dispatch(updateField({ path, value }));

    // 2. Optimized Two-Pass Validation (Target Field + Global Cross-Field Rules)
    const nextData = cloneDeep(formData);
    set(nextData, path, value);

    const fieldErrors = await validateField(path, nextData);
    
    // Merge new field/global errors into the error state
    dispatch(setErrors({ ...errors, ...fieldErrors }));
  };

  const handleSubmit = async () => {
    dispatch(submitForm());
    
    // Thorough full-form validation
    const allErrors = await validateForm(formData);
    dispatch(setErrors(allErrors));
  };

  return (
    <div className="form-card">
      <div className="form-header">
        <h2>Asset Configuration</h2>
        <p>Dynamic validation powered by Hyperjump JSON Schema</p>
      </div>
      <form className="dynamic-form" onSubmit={(e) => e.preventDefault()}>
        {Object.entries(config.validationRules.properties).map(([key, schema]) => (
          <FieldRenderer 
            key={key} 
            name={key} 
            schema={schema} 
            path={key}
            data={formData[key]}
            parentData={formData}
            errors={errors}
            onChange={handleFieldChange}
          />
        ))}
        <div className="form-actions">
            <button type="button" className="submit-btn" onClick={handleSubmit}>
                Save Configuration
            </button>
        </div>
      </form>
    </div>
  );
};

export default DynamicForm;
