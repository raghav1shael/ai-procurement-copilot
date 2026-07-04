sap.ui.define([
  "sap/ui/core/mvc/Controller",
  "sap/ui/model/json/JSONModel",
  "ai/procurement/copilot/service/AIService"
], function (Controller, JSONModel, AIService) {
  "use strict";

  return Controller.extend("ai.procurement.copilot.controller.Dashboard", {

    onInit: function () {
      this._oAIService = new AIService();
      this._loadDashboardData();
    },

    _loadDashboardData: function () {
      var oComponent = this.getOwnerComponent();
      var oService = oComponent.getProcurementService();

      var oStats = oService.getDashboardStats();
      oStats.monthlySpendDisplay = (oStats.monthlySpend / 1000).toFixed(1) + "K";
      this.getView().setModel(new JSONModel(oStats), "stats");

      this.getView().setModel(new JSONModel(oService.getSpendByDepartment()), "spendByDept");

      var aInsightTexts = this._oAIService.generateSpendInsights(oService.getPurchaseRequests());
      var aInsights = aInsightTexts.map(function (t) { return { text: t }; });
      this.getView().setModel(new JSONModel(aInsights), "insights");
    },

    onNavToRequests: function () {
      this.getOwnerComponent().getRouter().navTo("purchaseRequestList");
    },

    onNavToVendors: function () {
      this.getOwnerComponent().getRouter().navTo("vendorList");
    }
  });
});
