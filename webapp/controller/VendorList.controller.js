sap.ui.define([
  "sap/ui/core/mvc/Controller",
  "sap/ui/model/json/JSONModel",
  "sap/ui/core/Fragment",
  "ai/procurement/copilot/formatter/Formatter",
  "ai/procurement/copilot/service/AIService"
], function (Controller, JSONModel, Fragment, Formatter, AIService) {
  "use strict";

  return Controller.extend("ai.procurement.copilot.controller.VendorList", {
    formatter: Formatter,

    onInit: function () {
      this._oAIService = new AIService();
      this.getView().setModel(this.getOwnerComponent().getModel("vendors"), "vendors");
    },

    onVendorPress: function (oEvent) {
      var oCtx = oEvent.getSource().getBindingContext("vendors");
      var sVendorId = oCtx.getProperty("vendorId");
      this.getOwnerComponent().getRouter().navTo("vendorDetail", { vendorId: sVendorId });
    },

    onRecommendPress: function () {
      var oView = this.getView();
      if (!this._pDialog) {
        this._pDialog = Fragment.load({
          id: oView.getId(),
          name: "ai.procurement.copilot.fragment.VendorRecommendation",
          controller: this
        }).then(function (oDialog) {
          oView.addDependent(oDialog);
          oDialog.setModel(new JSONModel({ category: "", hasResult: false, ranked: [], explanation: "" }), "recommend");
          return oDialog;
        });
      }
      this._pDialog.then(function (oDialog) { oDialog.open(); });
    },

    onRecommendCategoryChange: function (oEvent) {
      var sCategory = oEvent.getParameter("selectedItem").getKey();
      var aVendors = this.getOwnerComponent().getProcurementService().getVendors();
      var oResult = this._oAIService.recommendVendor(aVendors, sCategory);

      var oDialog = sap.ui.getCore().byId(this.getView().getId() + "--vendorRecommendationDialog");
      oDialog.getModel("recommend").setData({
        category: sCategory,
        hasResult: !!oResult.recommended,
        ranked: oResult.ranked,
        explanation: oResult.recommended ? oResult.explanation : "No eligible vendors found for this category."
      });
    },

    onCloseRecommendDialog: function () {
      sap.ui.getCore().byId(this.getView().getId() + "--vendorRecommendationDialog").close();
    }
  });
});
