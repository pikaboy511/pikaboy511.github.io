/*
 * Copyright (c) 2015-2018 PolicyPak Software.  All rights reserved.
 */

(function() {
    const { runtime } = chrome;

    // When the extension is unloaded chrome.runtime.getManifest() returns undefined.
    function isValidRuntime() {
        return runtime && !!runtime.getManifest();
    }

    function shouldNavigateLink(link) {
        const target = link.target.toLowerCase();
        if (target === "_blank")
            return false;

        const protocol = link.protocol.toLowerCase();
        if (protocol !== "http:" && protocol !== "https:")
            return false;

        if (getUrlWithoutFragment(link.href) === getUrlWithoutFragment(document.baseURI))
            return false;

        return true;
    }

    function getUrlWithoutFragment(url) {
        const index = url.indexOf('#');
        if (index < 0)
            return url;

        return url.substr(0, index);
    }

    function openLink(link, event) {
        const url = link.href;

        const message = { type: "urlSettings", url: url };

        runtime.sendMessage(message,
            function(response) {
                if (response.newTab) {
                    window.open(url);
                }
                else {
                    link.dispatchEvent(event);
                }
            }
        );
    }

    function onLinkClick(event) {
        const link = event.currentTarget;

        // is extension unloaded
        if (!isValidRuntime()) {
            link.removeEventListener("click", onLinkClick, true);
            return;
        }
        
        // check if this event was triggered programmatically
        if (!event.isTrusted)
            return;

        if (!shouldNavigateLink(link))
            return;

        var clickEvent = new MouseEvent(event.type, event);

        event.preventDefault();
        event.stopPropagation();

        openLink(link, clickEvent);
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded",
            function() {
                for (let link of document.links) {
                    link.addEventListener("click", onLinkClick, true);
                }
            });
    }
    else {
        for (let link of document.links) {
            link.addEventListener("click", onLinkClick, true);
        }
    }
})();