// Serves the app at the short address by passing every request to the "aurafit" Worker.
export default {
  fetch: (request, env) => env.APP.fetch(request),
};
