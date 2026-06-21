import api from './api';

export interface CreateEmployeeDto {
  fullName: string;
  phoneNumber: string;
  password: string;
}

export interface Employee {
  id: number;
  fullName: string;
  phoneNumber: string;
}

export const employeeService = {
  createEmployee: async (data: CreateEmployeeDto) => {
    const response = await api.post('/Admin/create-employee', data);
    return response.data;
  },
  
  getAllEmployees: async (): Promise<Employee[]> => {
    try {
      const response = await api.get('/Admin/employees');
      return response.data;
    } catch (error) {
      console.error('Failed to fetch employees, using empty list', error);
      return [];
    }
  },

  deleteEmployee: async (userId: string | number) => {
    const response = await api.delete(`/Admin/delete-employee/${userId}`);
    return response.data;
  }
};
