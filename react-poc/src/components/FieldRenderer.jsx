import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { addListItem, removeListItem } from '../formSlice';
import get from 'lodash/get';

const FieldRenderer = ({ name, schema, path, data, parentData, errors, onChange }) => {
  const isSubmitted = useSelector((state) => state.form.isSubmitted);

  // Handle anyOf (like in 'reviewer')
  const actualSchema = schema.anyOf ? schema.anyOf.find(s => s.type === 'object') || schema.anyOf[0] : schema;
  
  const properties = actualSchema.properties;
  const isArray = actualSchema.type === 'array';

  if (properties && !isArray) {
    return (
      <fieldset className="field-group">
        <legend>{name.toUpperCase()}</legend>
        {Object.entries(properties).map(([childKey, childSchema]) => (
          <FieldRenderer
            key={childKey}
            name={childKey}
            schema={childSchema}
            path={`${path}.${childKey}`}
            data={get(data, childKey)}
            parentData={data}
            errors={errors}
            onChange={onChange}
          />
        ))}
      </fieldset>
    );
  }

  if (isArray) {
    return (
      <div className="array-field">
        <h3>{name.toUpperCase()}</h3>
        <ArrayManager 
            path={path} 
            itemSchema={schema.items} 
            items={data || []} 
            onChange={onChange}
        />
      </div>
    );
  }

  // Primitive inputs
  const error = errors[path];

  // Disabling Logic: if na is true disable value (for asset_card_url context)
  let isDisabled = false;
  if (path === 'asset_card_url.value' && parentData && parentData.na === true) {
      isDisabled = true;
  }

  return (
    <div className="form-field">
      <label htmlFor={path}>{name}</label>
      {schema.enum ? (
        <select 
          id={path} 
          value={data || ''} 
          disabled={isDisabled}
          onChange={(e) => onChange(path, e.target.value)}
        >
          <option value="">Select...</option>
          {schema.enum.map(opt => <option key={opt} value={opt}>{opt}</option>)}
        </select>
      ) : schema.type === 'boolean' ? (
        <input 
          type="checkbox" 
          id={path} 
          checked={!!data} 
          disabled={isDisabled}
          onChange={(e) => onChange(path, e.target.checked)} 
        />
      ) : (
        <input
          id={path}
          type={schema.format === 'date' ? 'date' : 'text'}
          value={data || ''}
          disabled={isDisabled}
          onChange={(e) => onChange(path, e.target.value)}
          placeholder={`Enter ${name}...`}
        />
      )}
      {isSubmitted && error && <span className="error-message">{error}</span>}
    </div>
  );
};

const ArrayManager = ({ path, itemSchema, items, onChange }) => {
    const dispatch = useDispatch();
    const [newItem, setNewItem] = useState({});

    const handleAdd = () => {
        dispatch(addListItem({ path, item: newItem }));
        setNewItem({});
    };

    const handleRemove = (index) => {
        dispatch(removeListItem({ path, index }));
    };

    const updateNewItemField = (field, value) => {
        setNewItem(prev => ({ ...prev, [field]: value }));
    };

    return (
        <div className="array-manager">
            <div className="mini-form">
                {Object.entries(itemSchema.properties || {}).map(([key, schema]) => (
                    <input 
                        key={key}
                        placeholder={key}
                        value={newItem[key] || ''}
                        onChange={(e) => updateNewItemField(key, e.target.value)}
                    />
                ))}
                <button type="button" onClick={handleAdd}>Add Item</button>
            </div>
            <table>
                <thead>
                    <tr>
                        {Object.keys(itemSchema.properties || {}).map(key => <th key={key}>{key}</th>)}
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    {items.map((item, idx) => (
                        <tr key={idx}>
                            {Object.keys(itemSchema.properties || {}).map(key => <td key={key}>{item[key]}</td>)}
                            <td>
                                <button type="button" className="remove-btn" onClick={() => handleRemove(idx)}>Remove</button>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

export default FieldRenderer;
