var modAPI_TechIndustryTycoon = {};
(function () {
	modAPI_TechIndustryTycoon.path = TechTycoon.getRelativePath();
	//this is the default modding API module that is loaded as the first mod and provides convenience methods for other mods.
	//generally methods are added to the global object TechTycoon.
	var ready = function () {
		//example calls

		//Examples.addTopic();
		//Examples.addPlatform();
		//Examples.addEvent();
		//Examples.addResearch();
	};

	var error = function () {
	};

	TechTycoon.loadJs([modAPI_TechIndustryTycoon.path + '/helpers/checks.js',
	modAPI_TechIndustryTycoon.path + '/api/persistence.js',
	modAPI_TechIndustryTycoon.path + '/api/events.js',
	modAPI_TechIndustryTycoon.path + '/api/platforms.js',
	modAPI_TechIndustryTycoon.path + '/api/topics.js',
	modAPI_TechIndustryTycoon.path + '/api/research.js',
	modAPI_TechIndustryTycoon.path + '/examples/examples.js'
	], ready, error);
})();
