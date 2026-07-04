sap.ui.define([], function () {
  "use strict";

  return {
    /**
     * Maps a purchase request / invoice status string to a sap.ui.core.ValueState
     * for consistent color-coding across ObjectStatus, MessageStrip, etc.
     */
    statusState: function (sStatus) {
      switch (sStatus) {
        case "Approved": return "Success";
        case "Pending Approval": return "Warning";
        case "Rejected": return "Error";
        case "Draft": return "None";
        default: return "None";
      }
    },

    riskState: function (sRiskLevel) {
      switch (sRiskLevel) {
        case "LOW": return "Success";
        case "MEDIUM": return "Warning";
        case "HIGH": return "Error";
        default: return "None";
      }
    },

    priorityState: function (sPriority) {
      switch (sPriority) {
        case "High": return "Error";
        case "Medium": return "Warning";
        case "Low": return "Success";
        default: return "None";
      }
    },

    currency: function (fAmount) {
      if (fAmount === undefined || fAmount === null) { return ""; }
      return "$" + Number(fAmount).toLocaleString("en-US");
    },

    percent: function (fValue) {
      if (fValue === undefined || fValue === null) { return ""; }
      return fValue + "%";
    },

    ratingIcon: function () {
      return "sap-icon://favorite";
    },

    blacklistedText: function (bBlacklisted) {
      return bBlacklisted ? "Blacklisted" : "Active";
    },

    blacklistedState: function (bBlacklisted) {
      return bBlacklisted ? "Error" : "Success";
    }
  };
});
