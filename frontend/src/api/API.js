import axios from 'axios';

const api = axios.create({
    baseURL: '/api/v1',
    withCredentials: true,
});

const enc = encodeURIComponent;
const data = (promise) => promise.then((res) => res.data);

// ping
export const ping = () => data(api.get('/ping'));
export const pingError = () => data(api.get('/ping/give-me-an-error'));

// users
export const createAccount = ({ username, email, password, city }) => data(api.post('/users/createAccount', { username, email, password, city }));
export const login = ({ email, password }) => data(api.post('/users/login', { email, password }));
export const logout = () => data(api.post('/users/logout'));
export const getMe = () => data(api.get('/users/me'));
export const getUser = (username) => data(api.get(`/users/getUser/${enc(username)}`));
export const getAllUsers = () => data(api.get('/users/getAllUsers'));

// spots
export const seedCity = (city) => data(api.post('/spots/seedCity', { city }));
export const getSpot = (slug) => data(api.get(`/spots/getSpot/${enc(slug)}`));
export const getSpotsByCity = (city) => data(api.get(`/spots/getSpotsByCity/${enc(city)}`));
export const createSpot = ({ title, description, banner, address, lat, lng, tags }) => data(api.post('/spots/createSpot', { title, description, banner, address, lat, lng, tags }));
export const addReview = (slug, review) => data(api.post('/spots/addReview', { slug, review }));
export const getCities = () => data(api.get('/spots/getCities'));
export const getCityById = (id) => data(api.get(`/spots/getCityById/${enc(id)}`));
export const searchSpots = ({ query, city }) => data(api.get('/spots/searchSpots', { params: { query, city } }));
export const getSpotsByCategory = ({ category, city }) => data(api.post('/spots/getSpotsByCategory', { category, city }));
// Only the logged-in creator can edit/delete; pass just the fields you want to change.
export const updatePost = (slug, changes) => data(api.patch('/spots/updatePost', { ...changes, slug }));
export const deletePost = (slug) => data(api.delete(`/spots/deletePost/${enc(slug)}`));
// events: each event from getAllEvents includes `slug` (its spot) and `_id` (pass to deleteEvent), sorted by start.
// start/end are required: Date objects or ISO strings (end must be after start). They come back as ISO strings.
export const addEvent = (slug, { title, description, start, end }) => data(api.post('/spots/addEvent', { slug, title, description, start, end }));
export const deleteEvent = (slug, eventId) => data(api.delete(`/spots/deleteEvent/${enc(slug)}/${enc(eventId)}`));
export const getAllEvents = () => data(api.get('/spots/getAllEvents'));

// filter
export const filterByCategory = ({ city, category }) => data(api.post('/filter/category', { city, category }));
export const filterByTags = ({ city, tags = [] }) => data(api.post('/filter/tags', { city, tags }));

//AI search
export const rankSpots = ({ query, city }) => data(api.post(`/rank/rank`, { query, city }));
export const generateSpotTags = ({ title, description }) => data(api.post('/ai/tags', { title, description }));
export const generateThemes = (city) => data(api.post('/ai/themes', { city }));
export const getSimilarSpots = (slug) => data(api.get(`/recommend/similar/${enc(slug)}`));
export const getRecommendedForYou = () => data(api.get('/recommend/forYou'));

//AI itinerary Gives up after 15 seconds so the page can fall back. 
export const buildItinerary = ({ city, date, start, end, interests }) =>
    data(api.post('/itinerary/build', { city, date, start, end, interests }, { timeout: 25000}));

// reports
export const reportSpot = (spotId, reason) => data(api.post('/report', { spotId, reason }));
export const getReports = () => data(api.get('/report'));
export const ignoreReport = (reportId) => data(api.delete(`/report/${enc(reportId)}`));
export const removeReportedSpot = (reportId) => data(api.delete(`/report/${enc(reportId)}/spot`));

// bookmark
export const bookmarkSpot = (slug) => data(api.post(`/bookmark/${enc(slug)}`));
export const unbookmarkSpot = (slug) => data(api.delete(`/bookmark/${enc(slug)}`));


export default api;