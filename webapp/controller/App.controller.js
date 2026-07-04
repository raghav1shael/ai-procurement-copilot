sap.ui.define([
  "sap/ui/core/mvc/Controller"
], function (Controller) {
  "use strict";

  return Controller.extend("ai.procurement.copilot.controller.App", {

    onInit: function () {
      this.getOwnerComponent().getRouter().attachRouteMatched(this._onRouteMatched, this);
    },

    _onRouteMatched: function (oEvent) {
      var sRouteName = oEvent.getParameter("name");
      var oSideNav = this.byId("sideNav");
      if (oSideNav) {
        oSideNav.setSelectedKey(sRouteName);
      }
    },

    onSideNavToggle: function () {
      var oToolPage = this.byId("toolPage");
      oToolPage.setSideExpanded(!oToolPage.getSideExpanded());
    },

    onNavItemSelect: function (oEvent) {
      var sKey = oEvent.getParameter("item").getKey();
      this.getOwnerComponent().getRouter().navTo(sKey);
    }
  });
});
