sap.ui.define([
  "sap/ui/core/mvc/Controller",
  "sap/ui/model/json/JSONModel",
  "sap/m/MessageToast",
  "sap/m/MessageBox",
  "ai/procurement/copilot/service/AIService"
], function (Controller, JSONModel, MessageToast, MessageBox, AIService) {
  "use strict";

  return Controller.extend("ai.procurement.copilot.controller.PurchaseRequestCreate", {

    onInit: function () {
      this._oAIService = new AIService();
      this._resetDraft();
      this.getView().setModel(this.getOwnerComponent().getModel("vendors"), "vendors");
    },

    _resetDraft: function () {
      this.getView().setModel(new JSONModel({
        employee: "", department: "", category: "", vendorId: "",
        amount: null, deliveryDate: "", priority: "Medium", description: ""
      }), "draft");
      var oStrip = this.byId("aiRecommendationStrip");
      if (oStrip) { oStrip.setVisible(false); }
    },

    onCategoryChange: function () {
      // Category changed - clear any stale AI recommendation
      this.byId("aiRecommendationStrip").setVisible(false);
    },

    onVendorChange: function () {
      this.byId("aiRecommendationStrip").setVisible(false);
    },

    onRecommendVendor: function () {
      var oDraft = this.getView().getModel("draft").getData();
      if (!oDraft.category) {
        MessageToast.show("Select a category first so the AI can recommend a vendor for it.");
        return;
      }
      var aVendors = this.getOwnerComponent().getProcurementService().getVendors();
      var oResult = this._oAIService.recommendVendor(aVendors, oDraft.category);

      var oStrip = this.byId("aiRecommendationStrip");
      if (!oResult.recommended) {
        oStrip.setText("No eligible vendors found for " + oDraft.category + ".").setType("Warning").setVisible(true);
        return;
      }

      // Apply the recommendation to the form
      this.getView().getModel("draft").setProperty("/vendorId", oResult.recommended.vendorId);

      oStrip.setText(
        "AI Recommendation: " + oResult.recommended.name + " (confidence " + oResult.recommended.confidence + "/100). " + oResult.explanation
      ).setType("Success").setVisible(true);
    },

    onSave: function () {
      var oDraft = this.getView().getModel("draft").getData();

      if (!oDraft.employee || !oDraft.department || !oDraft.category || !oDraft.vendorId || !oDraft.amount || !oDraft.deliveryDate) {
        MessageBox.warning("Please fill in all required fields before saving.");
        return;
      }

      var oVendor = this.getOwnerComponent().getProcurementService().getVendorById(oDraft.vendorId);
      oDraft.vendorName = oVendor ? oVendor.name : "";
      oDraft.currency = "USD";
      oDraft.amount = parseFloat(oDraft.amount);
      oDraft.status = "Pending Approval";

      var oCreated = this.getOwnerComponent().getProcurementService().createPurchaseRequest(oDraft);
      MessageToast.show("Purchase request " + oCreated.requestId + " created.");
      this._resetDraft();
      this.getOwnerComponent().getRouter().navTo("purchaseRequestList");
    },

    onNavBack: function () {
      this.getOwnerComponent().getRouter().navTo("purchaseRequestList");
    }
  });
});
