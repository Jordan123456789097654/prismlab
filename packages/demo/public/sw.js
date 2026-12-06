importScripts("/controller/controller.sw.js");

addEventListener("fetch", (e) => {
	if ($prismlabController.shouldRoute(e)) {
		e.respondWith($prismlabController.route(e));
	}
});
