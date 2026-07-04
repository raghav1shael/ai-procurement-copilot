sap.ui.define([
  "sap/ui/model/json/JSONModel"
], function (JSONModel) {
  "use strict";

  /**
   * ProcurementService
   * ------------------
   * Single source of truth for all procurement data (purchase requests,
   * vendors, quotations, invoices) in this app.
   *
   * DESIGN NOTE (for interviews): every read/write in the app goes through
   * this service, never directly through a raw JSONModel in a controller.
   * Today it's backed by local mock JSON loaded via JSONModel. Swapping this
   * for a real backend later (SAP OData service, a REST API, Supabase, etc.)
   * only means rewriting the methods in THIS file - no controller, view, or
   * fragment anywhere in the app needs to change, because they only ever
   * call service methods like getVendors() or createPurchaseRequest().
   * That's the "OData-ready architecture" called out in the project brief.
   */
  return function ProcurementService() {

    var oPurchaseRequestsModel = new JSONModel();
    oPurchaseRequestsModel.loadData("mockdata/purchaseRequests.json");

    var oVendorsModel = new JSONModel();
    oVendorsModel.loadData("mockdata/vendors.json");

    var oQuotationsModel = new JSONModel();
    oQuotationsModel.loadData("mockdata/quotations.json");

    var oInvoicesModel = new JSONModel();
    oInvoicesModel.loadData("mockdata/invoices.json");

    // ---------- Model getters (for binding whole collections to views) ----------

    this.getPurchaseRequestsModel = function () { return oPurchaseRequestsModel; };
    this.getVendorsModel = function () { return oVendorsModel; };
    this.getQuotationsModel = function () { return oQuotationsModel; };
    this.getInvoicesModel = function () { return oInvoicesModel; };

    // ---------- Purchase Requests ----------

    this.getPurchaseRequests = function () {
      return (oPurchaseRequestsModel.getData().purchaseRequests) || [];
    };

    this.getPurchaseRequestById = function (sRequestId) {
      return this.getPurchaseRequests().find(function (r) { return r.requestId === sRequestId; });
    };

    this.createPurchaseRequest = function (oRequest) {
      var aRequests = this.getPurchaseRequests();
      var iNextNum = aRequests.length + 41; // continue the mock numbering scheme
      oRequest.requestId = "PR-2026-" + String(iNextNum).padStart(4, "0");
      oRequest.createdDate = new Date().toISOString().slice(0, 10);
      oRequest.status = oRequest.status || "Draft";
      oRequest.workflowStage = oRequest.status === "Draft" ? "Draft" : "Manager Approval";
      aRequests.push(oRequest);
      oPurchaseRequestsModel.setProperty("/purchaseRequests", aRequests);
      oPurchaseRequestsModel.refresh(true);
      return oRequest;
    };

    this.updatePurchaseRequestStatus = function (sRequestId, sStatus) {
      var aRequests = this.getPurchaseRequests();
      var oReq = aRequests.find(function (r) { return r.requestId === sRequestId; });
      if (oReq) {
        oReq.status = sStatus;
        oPurchaseRequestsModel.refresh(true);
      }
      return oReq;
    };

    // ---------- Vendors ----------

    this.getVendors = function () {
      return (oVendorsModel.getData().vendors) || [];
    };

    this.getVendorById = function (sVendorId) {
      return this.getVendors().find(function (v) { return v.vendorId === sVendorId; });
    };

    this.getVendorsByCategory = function (sCategory) {
      return this.getVendors().filter(function (v) { return v.category === sCategory; });
    };

    // ---------- Quotations ----------

    this.getQuotations = function () {
      return (oQuotationsModel.getData().quotations) || [];
    };

    this.getQuotationsByRequestId = function (sRequestId) {
      return this.getQuotations().filter(function (q) { return q.requestId === sRequestId; });
    };

    // ---------- Invoices ----------

    this.getInvoices = function () {
      return (oInvoicesModel.getData().invoices) || [];
    };

    // ---------- Aggregates for Dashboard / Analytics ----------

    this.getDashboardStats = function () {
      var aRequests = this.getPurchaseRequests();
      var aVendors = this.getVendors();
      return {
        totalRequests: aRequests.length,
        pendingApprovals: aRequests.filter(function (r) { return r.status === "Pending Approval"; }).length,
        approvedRequests: aRequests.filter(function (r) { return r.status === "Approved"; }).length,
        rejectedRequests: aRequests.filter(function (r) { return r.status === "Rejected"; }).length,
        vendorCount: aVendors.length,
        monthlySpend: aRequests.reduce(function (sum, r) { return sum + (r.amount || 0); }, 0)
      };
    };

    this.getSpendByDepartment = function () {
      var aRequests = this.getPurchaseRequests();
      var oByDept = {};
      aRequests.forEach(function (r) {
        oByDept[r.department] = (oByDept[r.department] || 0) + r.amount;
      });
      return Object.keys(oByDept).map(function (k) { return { department: k, spend: oByDept[k] }; });
    };

    this.getSpendByVendor = function () {
      var aRequests = this.getPurchaseRequests();
      var oByVendor = {};
      aRequests.forEach(function (r) {
        oByVendor[r.vendorName] = (oByVendor[r.vendorName] || 0) + r.amount;
      });
      return Object.keys(oByVendor).map(function (k) { return { vendor: k, spend: oByVendor[k] }; });
    };
  };
});
