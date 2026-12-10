# EU Referendum 2016 Results by Region

An interactive web map of the 2016 UK EU Referendum ("Brexit") results by voting district. The user picks a region from a dropdown. The map filters to that region's districts and zooms to them, and a side panel lists each district's result. The map is symbolized by the percentage of votes to leave the EU.

**Live map:** [https://laurenfrick.github.io/EuReferendumResults/](https://laurenfrick.github.io/EuReferendumResults/)

- **Author:** Lauren Frick
- **Context:** Coursework for the Penn State Geospatial Programming and Web Map Development Graduate Certificate

[Screenshot of the EU Referendum results map](images/screenshot.png)

## Project goals

1. Take user input through a graphical interface (a region dropdown).
2. Update a list in a side panel from an attribute query that depends on the user's input.
3. Show the user's selection on the map by filtering the layer to the selected region and zooming to it.
4. Use publicly available data from a REST API (an ArcGIS feature service) rather than a local data file.

## Features

- **Region dropdown** (top-left), populated from the data itself rather than a hard-coded list
- **Filtering and zoom:** selecting a region limits the map to that region's districts and zooms to their combined extent
- **Side panel** (right) listing each district in the selected region with its result, for example "District name Result: Leave the EU"
- **List interaction:** clicking a district in the list zooms to it and opens its popup
- **Popups** on map features showing the district name, result, region, and percentage of leave votes (two decimal places)
- **Graduated color symbology** on the percentage of leave votes, with a legend (bottom-left)

## Data source

- **Dataset:** EU Referendum 2016 Results (excluding Gibraltar), published by Esri UK: [ArcGIS Online item page](https://www.arcgis.com/home/item.html?id=9e8b9dbdfd604ad2912c9821af08727a#overview)
- **REST endpoint:** [`EU_Referendum_2016_Results_excluding_Gibraltar` (FeatureServer)](https://services.arcgis.com/WQ9KVmV6xGGMnCiQ/arcgis/rest/services/EU_Referendum_2016_Results_excluding_Gibraltar/FeatureServer), which has a single polygon layer (`Eu_Ref_Results`, layer 0)
- **Item description:** The referendum took place on June 23, 2016, to decide whether the UK should leave or remain in the European Union. Results announced on June 24 showed 48% of the public wanted to remain and 52% wanted to leave. The dataset was provided by The Times and has been used to display how each area voted.
- **Sources:** PA | The Times | Esri UK
- **Fields used:**

  | Field | Type | Use |
  |---|---|---|
  | `pa_region` | string | Region names for the dropdown, and the attribute filter |
  | `votingAreaName` | string | District name in the popup and side panel list |
  | `winningAnswerText` | string | Result ("Leave the EU" or "Remain a member of the EU") in the popup and list |
  | `percentageLeaveVotes` | double | Map symbology and popup |

- The data is hosted by a third party. Its availability and content are controlled by the publisher. The layer reports a last data edit date of March 2020, and a maximum of 1,000 records per query.

## Technologies

- [ArcGIS Maps SDK for JavaScript](https://developers.arcgis.com/javascript/latest/) 4.34, loaded from the Esri CDN with the AMD `require()` loader
- Modules used: `Map`, `MapView`, `FeatureLayer`, `SimpleRenderer`, `SimpleFillSymbol`, `Legend`, and `Query`
- HTML, CSS, and JavaScript only, with no build step

## How it works

1. **Map and view.** A `Map` with the `gray-vector` basemap is displayed in a `MapView` centered on the UK (zoom 4).
2. **Layer.** A `FeatureLayer` points at the feature service, with a popup template and a renderer attached.
3. **Symbology.** A `SimpleRenderer` with a color visual variable shades each district on `percentageLeaveVotes` using an 11-stop diverging ramp from 0% to 100% (the ColorBrewer [BrBG](https://colorbrewer2.org/#type=diverging&scheme=BrBG&n=11) scheme). The ramp is neutral gray at 50%. Teal shades indicate less than 50% leave votes, and brown shades indicate more than 50%.
4. **Populating the dropdown.** Once the view and layer have loaded, the app queries the layer, collects the values of `pa_region`, removes duplicates and blanks, sorts them, and adds them as `<option>` elements.
5. **Initial filter.** The layer's `definitionExpression` is set to the first region in the list (`pa_region = '<region>'`), and the view zooms to the matching districts.
6. **User selection.** When the dropdown changes, the app:
   - closes any open popup,
   - updates the layer's `definitionExpression` to the new region and zooms to the matching districts, and
   - runs a `Query` with a `where` clause on `pa_region`, requesting all fields and geometry, and passes the results to the side panel.
7. **Side panel.** For each returned district, the app builds a list item, attaches the popup template to the feature, and stores the feature so the list can refer back to it.
8. **List clicks.** A single click listener on the list reads the clicked item's result ID, zooms to an expanded extent of that district, and opens its popup at the district centroid.
9. **Interface.** The dropdown panel is added to the view's UI with `view.ui.add()`, and the legend is added at bottom-left. The side panel is plain HTML and CSS positioned over the map.

## Repository structure

```
index.html    Page, SDK references, side panel, and dropdown container
style.css     Full-window layout, side panel, and dropdown styles
main.js       Map, layer, symbology, query, and interaction code
README.md     This file
```

## Running locally

Serve the folder over HTTP rather than opening the file directly:

```
python -m http.server 8000
```

Then open `http://localhost:8000/`.

## Known issues and planned updates

- **SDK version.** The project is pinned to version 4.34, the last 4.x release. Esri has deprecated AMD `require()` and widgets as of version 5.0 and has said `require()` will be removed in 6.0. A planned update is to migrate to version 6 of the SDK, which will involve:
  - replacing `require()` with `$arcgis.import()` and the single CDN module script,
  - replacing the `Legend` widget with the `arcgis-legend` component, and
  - testing the code against the breaking changes listed in the [release notes](https://developers.arcgis.com/javascript/latest/release-notes/).
- **Basemap.** `gray-vector` is a legacy basemap ID. It does not require an API key, but Esri's current basemap styles do.
- **Data dependency.** The app depends on the Esri UK feature service remaining available.
- **Scale range.** The service sets a visibility range for the layer, so districts are not drawn when zoomed in beyond about 1:36,000.

## Acknowledgements

Data: PA | The Times | Esri UK. The dataset is provided through [ArcGIS Online](https://www.arcgis.com/home/item.html?id=9e8b9dbdfd604ad2912c9821af08727a#overview). Refer to the item page for terms of use.

## References

- [FeatureLayer](https://developers.arcgis.com/javascript/latest/api-reference/esri-layers-FeatureLayer.html)
- [Query](https://developers.arcgis.com/javascript/latest/api-reference/esri-rest-support-Query.html)
- [SimpleRenderer and visual variables](https://developers.arcgis.com/javascript/latest/api-reference/esri-renderers-SimpleRenderer.html)
- [Legend](https://developers.arcgis.com/javascript/latest/api-reference/esri-widgets-Legend.html)
- [Programming patterns guide](https://developers.arcgis.com/javascript/latest/programming-patterns/)
