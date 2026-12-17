import { api, handleApiResponse } from './api.service';

const ENDPOINTS = {
  POSTS: '/web/connect/posts',
  POST_BY_ID: (id) => `/web/connect/posts/${id}`,
};

const explorePostsService = {
  createPost: (data) =>
    handleApiResponse(api.post(ENDPOINTS.POSTS, data)),

  updatePost: (postId, data) =>
    handleApiResponse(api.put(ENDPOINTS.POST_BY_ID(postId), data)),

  getPosts: (params = {}) =>
    handleApiResponse(api.get(ENDPOINTS.POSTS, { params })),

  deletePost: (postId) =>
    handleApiResponse(api.delete(ENDPOINTS.POST_BY_ID(postId))),

  getCategories: () =>
    handleApiResponse(api.get('/web/connect/content-categories')),
};

export default explorePostsService;
