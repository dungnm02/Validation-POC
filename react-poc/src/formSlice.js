import { createSlice } from '@reduxjs/toolkit';
import initialData from './data.json';
import set from 'lodash/set';
import get from 'lodash/get';

const formSlice = createSlice({
  name: 'form',
  initialState: {
    data: initialData.properties,
    errors: {},
    isSubmitted: false,
  },
  reducers: {
    submitForm: (state) => {
      state.isSubmitted = true;
    },
    updateField: (state, action) => {
      const { path, value } = action.payload;
      set(state.data, path, value);
    },
    setFieldErrors: (state, action) => {
      const { path, errors } = action.payload;
      state.errors[path] = errors;
    },
    setErrors: (state, action) => {
      state.errors = action.payload;
    },
    addListItem: (state, action) => {
      const { path, item } = action.payload;
      const list = get(state.data, path) || [];
      list.push(item);
      set(state.data, path, list);
    },
    removeListItem: (state, action) => {
      const { path, index } = action.payload;
      const list = get(state.data, path) || [];
      list.splice(index, 1);
      set(state.data, path, list);
    }
  },
});

export const { updateField, setFieldErrors, setErrors, addListItem, removeListItem, submitForm } = formSlice.actions;
export default formSlice.reducer;
