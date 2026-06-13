$(function() {
  tagMod.patch(UI, "showCreateEngineMenu", function() {
    function updateEngineCostLabel() {
      var costLabel = $("#createEngineMenu .windowCostLabel");
      var costValue = costLabel.text().trim().substr("Cost: {0}".localize().format("").length);
      costLabel.html("Cost: {0}".localize().format('<span class="tm-cr">' + costValue + "</span>"));
    }

    tagMod.convertSelectList($("#createEngineMenu .enginePartsContainer"));
    $("#createEngineMenu").on("click", updateEngineCostLabel);
    updateEngineCostLabel();
  });
});
