/*
 * Copyright (c) 2015-2022 PolicyPak Software.  All rights reserved.
 */


self.importScripts('routerClient.js');

const { runtime, windows, webRequest, tabs } = chrome;

BrowserExtension = {};

BrowserExtension._webRequestFilter = { urls: ['<all_urls>'], types: ['main_frame'] };

BrowserExtension._webRequestOptions = [];

BrowserExtension.cseVersion = "unknown";

BrowserExtension.run = function () {
    runtime.onMessage.addListener(
        this._onPageMessage.bind(this)
    );

    webRequest.onBeforeRequest.addListener(
        this._processRequest.bind(this),
        this._webRequestFilter,
        this._webRequestOptions
    );

    webRequest.onBeforeRedirect.addListener(
        this._processRequest.bind(this),
        this._webRequestFilter
    );

    webRequest.onErrorOccurred.addListener(
        this._processRequest.bind(this),
        this._webRequestFilter
    );

    windows.onCreated.addListener(function () {
        RouterClient.initialize(this._onInitialized.bind(this));
    }.bind(this));

    windows.onRemoved.addListener(function () {
        windows.getAll({}, function (windows) {
            if (windows.length === 0)
                RouterClient.uninitialize();
        });
    }.bind(this));

    windows.getAll({}, function (windows) {
        if (windows.length > 0)
            RouterClient.initialize(this._onInitialized.bind(this));
    }.bind(this));
};

BrowserExtension._executeScript = function(tabId) {
    tabs.executeScript(tabId, { file: "content.js", runAt: "document_start" }, function() {
        if (runtime.lastError)
            return;
    });
};

BrowserExtension._onInitialized = function() {
    RouterClient.logPrint("Going to get CSE version number");
	RouterClient.getCseVersion((response) => {
		if (response.errorCode == 0 && response.version) {
			BrowserExtension.cseVersion = response.version;
            RouterClient.logPrint("CSE Version received. Version: {0}", response.version);
		}
		else
		{
            RouterClient.logPrint("Couldn't get CSE version. Error Code: {0}", response.errorCode);
		}
	});

    RouterClient.getRoutesConfiguration((response) => {

        if (!response.hasNewTabRoutes) {
            RouterClient.logPrint("Keep tab open policy settings were not found. New policy settings will take effect after browser restart.");
            return;
        }

        RouterClient.logPrint("Keep tab open policy settings were found. Content scripts will be injected.");

        tabs.query({ url: "*://*/*" }, function (openTabs) {
            for (let tab of openTabs) {
                this._executeScript(tab.id);
            }
        }.bind(this));

        tabs.onUpdated.addListener(function (tabId, changeInfo, tab) {
            if (changeInfo.status !== "complete")
                return;

            this._executeScript(tab.id);
        }.bind(this));
    });
};

BrowserExtension._processRequest = function (details) {
    if (!details.tabId || details.tabId === tabs.TAB_ID_NONE) {
        return;
    }

    tabs.get(details.tabId, function () {
        if (runtime.lastError)
            return;

        RouterClient.logPrint('Before Request: Url = "{0}"; RequestId = {1}', details.url, details.requestId);
        RouterClient.getRoutingData(details.requestId, details.url, function (routingResult, redirectUrl) {
            RouterClient.logPrint("Routing Result: {0}", routingResult.toString());

            var fallThrough = true;
            var block = false;
            var redirect = false;

            if (routingResult === RoutingResult.OtherBrowser) {
                fallThrough = false;
            }
            else if (routingResult === RoutingResult.BlockedUrl) {
                block = true;
            }
            else if (routingResult === RoutingResult.RedirectUrl && redirectUrl) {
                redirect = true;
            }

            if (!fallThrough)
                tabs.remove(details.tabId); // close tab

            if (block)
                tabs.update(details.tabId, { url: "about:blank" });

            if (redirect)
                tabs.update(details.tabId, { url: redirectUrl });

        }.bind(this));

    }.bind(this));
};

BrowserExtension._onPageMessage = function (request, sender, sendResponse) {
    switch (request.type) {
        case "urlSettings":
            RouterClient.logPrint("Requesting setting for URL: '{0}'...", request.url);
            RouterClient.getUrlSettings(request.url, sendResponse);
            break;
        default:
            break;
    }
    return true;
};

BrowserExtension.run();
