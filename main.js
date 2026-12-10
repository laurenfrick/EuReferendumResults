require([
  "esri/Map",
  "esri/views/MapView",
  "esri/layers/FeatureLayer",
  "esri/renderers/SimpleRenderer",
  "esri/symbols/SimpleFillSymbol",
  "esri/Graphic",
  "esri/widgets/Legend",
  "esri/rest/support/Query"
], (
  Map,
  MapView,
  FeatureLayer,
  SimpleRenderer,
  SimpleFillSymbol,
  Graphic,
  Legend,
  Query
) => {
  // create map object
  const map = new Map({
    basemap: "gray-vector"
  });

  // create view object
  const view = new MapView({
    container: "viewDiv",
    map: map,
    zoom: 4,
    center: [-2, 54]
  });

  // define default symbol
  const defaultSym = new SimpleFillSymbol({
    outline: {
      color: "white",
      width: "0.3"
    }
  });

  // Create stops for visual variable renderer
  const districtRenderer = new SimpleRenderer({
    symbol: defaultSym,
    label: "Voting Districts",
    visualVariables: [
      {
        type: "color",
        field: "percentageLeaveVotes",
        stops: [
          { value: 0, color: "#003c30", label: "0%" },
          { value: 10, color: "#01665e", label: "10%" },
          { value: 20, color: "#35978f", label: "20%" },
          { value: 30, color: "#80cdc1", label: "30%" },
          { value: 40, color: "#c7eae5", label: "40%" },
          { value: 50, color: "#f5f5f5", label: "50%" },
          { value: 60, color: "#f6e8c3", label: "60%" },
          { value: 70, color: "#dfc27d", label: "70%" },
          { value: 80, color: "#bf812d", label: "80%" },
          { value: 90, color: "#8c510a", label: "90%" },
          { value: 100, color: "#543005", label: "100%" }
        ]
      }
    ]
  });

  // Create popup template
  const template = {
    title: "Voting District: {votingAreaName}",
    content:
      "Election Result: {winningAnswerText}<br/>Region: {pa_region}<br/>Percent Leave Votes: {percentageLeaveVotes}",
    fieldInfos: [
      {
        fieldName: "votingAreaName"
      },
      { fieldName: "winningAnswerText" },
      { fieldName: "pa_region" },
      {
        fieldName: "percentageLeaveVotes",
        format: {
          digitSeparator: false,
          places: 2
        }
      }
    ]
  };

  // create voting district layer
  const districtLyr = new FeatureLayer({
    url:
      "https://services.arcgis.com/WQ9KVmV6xGGMnCiQ/arcgis/rest/services/EU_Referendum_2016_Results_excluding_Gibraltar/FeatureServer",
    popupTemplate: template,
    renderer: districtRenderer
  });

  // add voting districts and query layer to map
  map.add(districtLyr);

  // create legend
  const legend = new Legend({
    view: view,
    layerInfos: [{ layer: districtLyr, title: "Percent Leave Votes" }]
  });

  // add legend to map
  view.ui.add(legend, "bottom-left");

  //create variable to represent region dropdown selector HTML element
  var regionSelect = document.getElementById("regionSelect");

  //create variable to represent list of results for side panel
  const listNode = document.getElementById("list_districts");

  //when view loads, query districts layer based on region selector
  view
    .when(function () {
      return districtLyr.when(function () {
        var query = districtLyr.createQuery();
        query.outFields = ["pa_region"];     // only return this attribute
        query.returnGeometry = false;        // skip the polygons
        query.returnDistinctValues = true;   // one record per unique region
        query.orderByFields = ["pa_region"];
        return districtLyr.queryFeatures(query);
      });
    })
    .then(getValues)
    .then(getUniqueValues)
    .then(addToSelect);

  // return an array of all the values in the pa_region field of the districts layer
  function getValues(response) {
    var features = response.features;
    var values = features.map(function (feature) {
      return feature.attributes.pa_region;
    });
    return values;
  }

  // return an array of unique values in the pa_region field of the districts layer
  function getUniqueValues(values) {
    var uniqueValues = [];

    values.forEach(function (item, i) {
      if (
        (uniqueValues.length < 1 || uniqueValues.indexOf(item) === -1) &&
        item !== ""
      ) {
        uniqueValues.push(item);
      }
    });
    return uniqueValues;
  }

  // query the districts in a region and populate the side panel
  function updateListForRegion(region) {
    const regionQuery = new Query({
      where: "pa_region = '" + region + "'",
      outFields: ["*"],
      returnGeometry: true
    });

  return districtLyr.queryFeatures(regionQuery).then(updateSidePanel);
}
  // Add the unique values to the region select element. This will allow the user to filter districts by region.
  function addToSelect(values) {
    values.sort();
    values.forEach(function (value) {
      var option = document.createElement("option");
      option.text = value;
      regionSelect.add(option);
      return updateListForRegion(regionSelect.value);
    });

    return setDistrictsDefinitionExpression(regionSelect.value);
  }

  // set the definition expression on the districts layer to reflect the selection of the user
  function setDistrictsDefinitionExpression(newValue) {
    districtLyr.definitionExpression = "pa_region = '" + newValue + "'";

    return queryForDistrictGeometries();
  }

  // Get all the geometries of the districts layer the createQuery() method creates a query object that respects the definitionExpression of the layer
  function queryForDistrictGeometries() {
    var districtQuery = districtLyr.createQuery();

    return districtLyr.queryFeatures(districtQuery).then(function (response) {
      var districtGeometries = response.features.map(function (feature) {
        return feature.geometry;
      });
      view.goTo(districtGeometries);
      return districtGeometries;
    });
  }

  //create an empty array to hold graphics results
    var graphics = [];
  
  //function to display query results in side panel list
  function updateSidePanel(results) {
    graphics = [];
    const fragment = document.createDocumentFragment();

    results.features.forEach(function (district, index) {
      district.popupTemplate = template;
      
      //add query results to empty array
      graphics.push(district);

      const attributes = district.attributes;
      const name =
        attributes.votingAreaName +
        " Result: " +
        attributes.winningAnswerText;
      const li = document.createElement("li");

      li.classList.add("panel-result");
      li.tabIndex = 0;
      li.setAttribute("data-result-id", index);
      li.textContent = name;

      fragment.appendChild(li);
    });

    listNode.innerHTML = "";
    listNode.appendChild(fragment);
  }

  //when user clicks on list, display popup for feature
  listNode.addEventListener("click", onListClickHandler);
  function onListClickHandler(event) {
    const target = event.target;
    const resultId = target.getAttribute("data-result-id");

    const result = resultId && graphics && graphics[parseInt(resultId, 10)];

    if (result) {
      view.goTo(result.geometry.extent.expand(2));
      view.popup.open({
        features: [result],
        location: result.geometry.centroid
      });
    }
  }

  function showDistricts(event) {
    //if there is a popup open, close it
    view.popup.close();

    // retrieve the region selected in the dropdown
    const region = event.target.value;

    //update definition expression on districts layer
    setDistrictsDefinitionExpression(region);
    return updateListForRegion(region);
 }

    //return districts in the region and update side panel
    return districtLyr.queryFeatures(regionQuery).then(updateSidePanel);
  }

  //when region is selected in dropdown, update district query and side panel
  regionSelect.addEventListener("change", showDistricts);

  //add dropdown selector div to map view
  view.ui.add("optionsDiv", "top-left");
});
