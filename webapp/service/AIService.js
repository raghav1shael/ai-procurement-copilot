sap.ui.define([], function () {
  "use strict";

  /**
   * AIService
   * ---------
   * Implements every AI feature in the app as EXPLAINABLE logic - weighted
   * scoring engines and heuristics with human-readable reasoning - rather
   * than opaque calls to a third-party LLM.
   *
   * DESIGN NOTE (for interviews): this is a deliberate architectural choice,
   * not a limitation. Three reasons:
   *   1. Explainability - a buyer/approver can see exactly WHY a vendor was
   *      recommended or an invoice was flagged, which matters in procurement
   *      decisions that need to be defensible to Finance/Audit.
   *   2. No external dependency - the app has zero API keys, zero network
   *      calls, and zero cost to run, so it demos reliably every time.
   *   3. Swappable - every method below has a narrow, single-purpose
   *      signature (e.g. recommendVendor(vendors, category)). Swapping the
   *      internals for a real OpenAI/Gemini call is a contained change to
   *      this one file; nothing else in the app would need to change.
   */
  return function AIService() {

    // ================= 1. AI VENDOR RECOMMENDATION =================

    /**
     * Scores every vendor in a category on price, quality, delivery, and
     * risk, and returns them ranked with a plain-English explanation for
     * the top choice.
     */
    this.recommendVendor = function (aVendors, sCategory) {
      var aCandidates = sCategory
        ? aVendors.filter(function (v) { return v.category === sCategory; })
        : aVendors.slice();

      aCandidates = aCandidates.filter(function (v) { return !v.blacklisted; });

      var WEIGHTS = { price: 0.25, quality: 0.35, delivery: 0.25, risk: 0.15 };

      var aScored = aCandidates.map(function (v) {
        var riskComponent = 100 - v.riskScore; // invert so higher = better
        var confidence = Math.round(
          v.priceScore * WEIGHTS.price +
          v.qualityScore * WEIGHTS.quality +
          v.deliveryScore * WEIGHTS.delivery +
          riskComponent * WEIGHTS.risk
        );
        return Object.assign({}, v, { confidence: confidence });
      }).sort(function (a, b) { return b.confidence - a.confidence; });

      if (aScored.length === 0) {
        return { recommended: null, ranked: [], explanation: "No eligible vendors found for this category." };
      }

      var oTop = aScored[0];
      var oRunnerUp = aScored[1];
      var aReasons = [];

      aReasons.push("Overall confidence score of " + oTop.confidence + "/100, the highest among " + aScored.length + " eligible vendors.");
      if (oTop.qualityScore >= 85) aReasons.push("Strong quality track record (" + oTop.qualityScore + "/100 quality score, " + oTop.defectRate + "% defect rate).");
      if (oTop.riskScore <= 20) aReasons.push("Low risk profile (risk score " + oTop.riskScore + "/100).");
      if (oTop.onTimeDeliveryRate >= 90) aReasons.push("Reliable delivery (" + oTop.onTimeDeliveryRate + "% on-time rate, avg " + oTop.avgDeliveryDays + " days).");
      if (oRunnerUp && oTop.priceScore < oRunnerUp.priceScore) {
        aReasons.push("Note: " + oRunnerUp.name + " scores higher on price (" + oRunnerUp.priceScore + " vs " + oTop.priceScore + "), but " + oTop.name + " wins on overall quality and risk.");
      }

      return {
        recommended: oTop,
        ranked: aScored,
        explanation: aReasons.join(" ")
      };
    };

    // ================= 2. AI QUOTATION SUMMARIZATION =================

    /**
     * Extracts structured comparison fields from raw quotation text/data
     * and produces a plain-English summary + recommendation across a set
     * of quotations for the same purchase request.
     */
    this.summarizeQuotations = function (aQuotations) {
      if (!aQuotations || aQuotations.length === 0) {
        return { summary: "No quotations available for comparison.", comparison: [], recommendedQuotationId: null };
      }

      var aComparison = aQuotations.map(function (q) {
        return {
          quotationId: q.quotationId,
          vendorName: q.vendorName,
          price: q.price,
          deliveryDays: q.deliveryDays,
          warrantyMonths: q.warrantyMonths,
          paymentTerms: q.paymentTerms
        };
      });

      var oCheapest = aComparison.reduce(function (a, b) { return b.price < a.price ? b : a; });
      var oFastest = aComparison.reduce(function (a, b) { return b.deliveryDays < a.deliveryDays ? b : a; });
      var oBestWarranty = aComparison.reduce(function (a, b) { return b.warrantyMonths > a.warrantyMonths ? b : a; });

      // simple weighted score: cheaper + faster + longer warranty = better,
      // normalized against the range present in this comparison set
      var minPrice = Math.min.apply(null, aComparison.map(function (c) { return c.price; }));
      var maxPrice = Math.max.apply(null, aComparison.map(function (c) { return c.price; }));
      var minDays = Math.min.apply(null, aComparison.map(function (c) { return c.deliveryDays; }));
      var maxDays = Math.max.apply(null, aComparison.map(function (c) { return c.deliveryDays; }));
      var maxWarranty = Math.max.apply(null, aComparison.map(function (c) { return c.warrantyMonths; }));

      function norm(val, min, max, invert) {
        if (max === min) return 100;
        var pct = ((val - min) / (max - min)) * 100;
        return invert ? 100 - pct : pct;
      }

      aComparison.forEach(function (c) {
        var priceScore = norm(c.price, minPrice, maxPrice, true);
        var deliveryScore = norm(c.deliveryDays, minDays, maxDays, true);
        var warrantyScore = maxWarranty ? (c.warrantyMonths / maxWarranty) * 100 : 0;
        c.overallScore = Math.round(priceScore * 0.4 + deliveryScore * 0.3 + warrantyScore * 0.3);
      });

      var oBest = aComparison.slice().sort(function (a, b) { return b.overallScore - a.overallScore; })[0];

      var sSummary = aComparison.length + " quotations compared. " +
        oCheapest.vendorName + " offers the lowest price ($" + oCheapest.price.toLocaleString() + "). " +
        oFastest.vendorName + " offers the fastest delivery (" + oFastest.deliveryDays + " days). " +
        oBestWarranty.vendorName + " offers the longest warranty (" + oBestWarranty.warrantyMonths + " months). " +
        "Recommended: " + oBest.vendorName + " (overall score " + oBest.overallScore + "/100), balancing price, delivery, and warranty.";

      return {
        summary: sSummary,
        comparison: aComparison,
        recommendedQuotationId: oBest.quotationId
      };
    };

    // ================= 3. AI PROCUREMENT CHAT ASSISTANT =================

    /**
     * A pattern-matching natural-language query engine over the procurement
     * data. Not a generic LLM call - each intent below runs real logic
     * against the actual vendors/requests/invoices, so answers are always
     * grounded in the app's real data.
     */
    this.answerQuery = function (sQuery, oContext) {
      var q = sQuery.toLowerCase();
      var aVendors = oContext.vendors || [];
      var aRequests = oContext.purchaseRequests || [];
      var aInvoices = oContext.invoices || [];

      // "lowest price" / "cheapest vendor"
      if (/(lowest|cheapest|best) price/.test(q) || /cheapest vendor/.test(q)) {
        var oCheapVendor = aVendors.slice().sort(function (a, b) { return b.priceScore - a.priceScore; })[0];
        return oCheapVendor
          ? oCheapVendor.name + " has the best price score (" + oCheapVendor.priceScore + "/100) among all vendors."
          : "No vendor data available.";
      }

      // "fastest delivery" / "shortest delivery"
      if (/(fastest|shortest|quickest) delivery/.test(q) || /delivers fastest/.test(q)) {
        var oFastVendor = aVendors.slice().sort(function (a, b) { return a.avgDeliveryDays - b.avgDeliveryDays; })[0];
        return oFastVendor
          ? oFastVendor.name + " has the shortest average delivery time: " + oFastVendor.avgDeliveryDays + " days (" + oFastVendor.onTimeDeliveryRate + "% on-time rate)."
          : "No vendor data available.";
      }

      // "high-risk suppliers" / "risky vendors"
      if (/(high.?risk|risky) (supplier|vendor)/.test(q)) {
        var aRisky = aVendors.filter(function (v) { return v.riskLevel === "HIGH" || v.blacklisted; });
        if (aRisky.length === 0) return "No high-risk suppliers found. All vendors are currently LOW or MEDIUM risk.";
        return "High-risk suppliers: " + aRisky.map(function (v) {
          return v.name + " (risk score " + v.riskScore + (v.blacklisted ? ", BLACKLISTED" : "") + ")";
        }).join("; ") + ".";
      }

      // "what should I approve first" / "priority"
      if (/(approve first|priority|urgent)/.test(q)) {
        var aPending = aRequests.filter(function (r) { return r.status === "Pending Approval"; })
          .sort(function (a, b) {
            var order = { High: 0, Medium: 1, Low: 2 };
            return order[a.priority] - order[b.priority] || b.amount - a.amount;
          });
        if (aPending.length === 0) return "There are no pending approvals right now.";
        var oTop = aPending[0];
        return "Approve " + oTop.requestId + " first: " + oTop.priority + " priority, $" + oTop.amount.toLocaleString() +
          ", requested by " + oTop.employee + " (" + oTop.department + "). " +
          (aPending.length > 1 ? "There are " + (aPending.length - 1) + " other pending requests after this one." : "");
      }

      // "summarize [vendor]'s quotation" or "summarize quotation"
      if (/summarize/.test(q) && /quotation/.test(q)) {
        return "Open the Quotation Comparison screen and select a purchase request to see an AI-generated summary comparing all submitted quotations for that request.";
      }

      // "how many pending" / "pending approvals"
      if (/pending/.test(q)) {
        var iPending = aRequests.filter(function (r) { return r.status === "Pending Approval"; }).length;
        return "There are currently " + iPending + " purchase request(s) pending approval.";
      }

      // "total spend" / "monthly spend"
      if (/(total|monthly) spend/.test(q)) {
        var total = aRequests.reduce(function (s, r) { return s + r.amount; }, 0);
        return "Total spend across all purchase requests this period: $" + total.toLocaleString() + ".";
      }

      // "duplicate invoice"
      if (/duplicate invoice/.test(q)) {
        var oDupResult = this.detectInvoiceIssues(aInvoices);
        var aDup = oDupResult.filter(function (r) { return r.issues.some(function (i) { return i.type === "DUPLICATE"; }); });
        return aDup.length === 0
          ? "No duplicate invoices detected."
          : aDup.length + " duplicate invoice(s) detected: " + aDup.map(function (d) { return d.invoiceNumber; }).join(", ") + ". Open Risk Analysis for details.";
      }

      return "I can help with vendor comparisons, delivery times, risk suppliers, approval priorities, spend totals, and invoice issues. Try asking things like \"which vendor has the shortest delivery time\" or \"show high-risk suppliers\".";
    }.bind(this);

    // ================= 4. AI SPEND INSIGHTS =================

    this.generateSpendInsights = function (aRequests) {
      var aInsights = [];
      var oByDept = {};
      var oByCategory = {};

      aRequests.forEach(function (r) {
        oByDept[r.department] = (oByDept[r.department] || 0) + r.amount;
        oByCategory[r.category] = (oByCategory[r.category] || 0) + r.amount;
      });

      var aDeptEntries = Object.entries(oByDept).sort(function (a, b) { return b[1] - a[1]; });
      if (aDeptEntries.length) {
        aInsights.push(aDeptEntries[0][0] + " is the highest-spending department at $" + aDeptEntries[0][1].toLocaleString() + ".");
      }

      var aCatEntries = Object.entries(oByCategory).sort(function (a, b) { return b[1] - a[1]; });
      if (aCatEntries.length) {
        aInsights.push(aCatEntries[0][0] + " accounts for the largest share of spend ($" + aCatEntries[0][1].toLocaleString() + ").");
      }

      var aHighValue = aRequests.filter(function (r) { return r.amount > 50000; });
      if (aHighValue.length) {
        aInsights.push(aHighValue.length + " request(s) exceed $50,000 and may warrant additional scrutiny.");
      }

      var aRejected = aRequests.filter(function (r) { return r.status === "Rejected"; });
      if (aRejected.length) {
        var rejectedValue = aRejected.reduce(function (s, r) { return s + r.amount; }, 0);
        aInsights.push(aRejected.length + " request(s) were rejected, representing $" + rejectedValue.toLocaleString() + " in avoided spend.");
      }

      return aInsights;
    };

    // ================= 5. AI RISK SCORE (per vendor, already in mock data,
    //     but exposed here as a recomputation method to show real logic) ====

    this.computeVendorRiskScore = function (oVendor) {
      var score = 0;
      var aReasons = [];

      if (oVendor.onTimeDeliveryRate < 70) { score += 25; aReasons.push("Low on-time delivery rate (" + oVendor.onTimeDeliveryRate + "%)"); }
      if (oVendor.defectRate > 3) { score += 25; aReasons.push("Elevated defect rate (" + oVendor.defectRate + "%)"); }
      if (oVendor.yearsActive < 3) { score += 15; aReasons.push("Limited trading history (" + oVendor.yearsActive + " year(s))"); }
      if (oVendor.certifications.length === 0) { score += 15; aReasons.push("No quality certifications on file"); }
      if (oVendor.blacklisted) { score += 40; aReasons.push("Vendor is on the blacklist"); }
      if (oVendor.totalOrders < 10) { score += 10; aReasons.push("Low order history (" + oVendor.totalOrders + " orders) limits confidence"); }

      score = Math.min(score, 100);
      var level = score > 60 ? "HIGH" : score > 30 ? "MEDIUM" : "LOW";

      return { riskScore: score, riskLevel: level, reasons: aReasons };
    };

    // ================= 6. AI DUPLICATE INVOICE / FRAUD DETECTION =================

    /**
     * Scans invoices for: duplicate invoice numbers, price mismatches
     * against the originating purchase request, blacklisted vendors, and
     * missing GST - the same explainable-rules pattern used across the app.
     */
    this.detectInvoiceIssues = function (aInvoices, aPurchaseRequests, aVendors) {
      aPurchaseRequests = aPurchaseRequests || [];
      aVendors = aVendors || [];

      var seenNumbers = {};

      return aInvoices.map(function (inv) {
        var aIssues = [];

        // Duplicate invoice number
        var key = inv.vendorId + "::" + inv.invoiceNumber;
        if (seenNumbers[key]) {
          aIssues.push({ type: "DUPLICATE", message: "Duplicate of invoice " + seenNumbers[key] + " (same vendor + invoice number)" });
        } else {
          seenNumbers[key] = inv.invoiceId;
        }

        // Price mismatch vs originating PO
        var oPR = aPurchaseRequests.find(function (r) { return r.requestId === inv.relatedRequestId; });
        if (oPR) {
          var ratio = inv.amount / oPR.amount;
          if (ratio >= 1.5) {
            aIssues.push({ type: "PRICE_MISMATCH", message: "Invoice amount is " + ratio.toFixed(1) + "x the original purchase request amount ($" + oPR.amount.toLocaleString() + ")" });
          }
          if (oPR.status === "Rejected") {
            aIssues.push({ type: "REJECTED_PR", message: "Invoice references a REJECTED purchase request - should not have been fulfilled" });
          }
        }

        // Blacklisted vendor
        var oVendor = aVendors.find(function (v) { return v.vendorId === inv.vendorId; });
        if (oVendor && oVendor.blacklisted) {
          aIssues.push({ type: "BLACKLISTED_VENDOR", message: "Vendor " + oVendor.name + " is blacklisted" });
        }

        // Missing GST
        if (!inv.gstIncluded) {
          aIssues.push({ type: "MISSING_GST", message: "GST/tax not included on this invoice" });
        }

        var riskLevel = aIssues.length >= 2 ? "HIGH" : aIssues.length === 1 ? "MEDIUM" : "LOW";

        return Object.assign({}, inv, { issues: aIssues, riskLevel: riskLevel });
      });
    };
  };
});
