import { api, handleApiResponse } from './api.service';

const ENDPOINTS = {
  BASE: '/web/payments',
  RETRY: (id) => `/web/payments/${id}/retry-fulfilment`,
};

const paymentService = {
  getAll: (params = {}) => handleApiResponse(api.get(ENDPOINTS.BASE, { params })),
  retryFulfilment: (id) => handleApiResponse(api.post(ENDPOINTS.RETRY(id))),
};

export default paymentService;
