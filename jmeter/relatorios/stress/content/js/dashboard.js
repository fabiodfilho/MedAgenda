/*
   Licensed to the Apache Software Foundation (ASF) under one or more
   contributor license agreements.  See the NOTICE file distributed with
   this work for additional information regarding copyright ownership.
   The ASF licenses this file to You under the Apache License, Version 2.0
   (the "License"); you may not use this file except in compliance with
   the License.  You may obtain a copy of the License at

       http://www.apache.org/licenses/LICENSE-2.0

   Unless required by applicable law or agreed to in writing, software
   distributed under the License is distributed on an "AS IS" BASIS,
   WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   See the License for the specific language governing permissions and
   limitations under the License.
*/
var showControllersOnly = false;
var seriesFilter = "";
var filtersOnlySampleSeries = true;

/*
 * Add header in statistics table to group metrics by category
 * format
 *
 */
function summaryTableHeader(header) {
    var newRow = header.insertRow(-1);
    newRow.className = "tablesorter-no-sort";
    var cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 1;
    cell.innerHTML = "Requests";
    newRow.appendChild(cell);

    cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 3;
    cell.innerHTML = "Executions";
    newRow.appendChild(cell);

    cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 7;
    cell.innerHTML = "Response Times (ms)";
    newRow.appendChild(cell);

    cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 1;
    cell.innerHTML = "Throughput";
    newRow.appendChild(cell);

    cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 2;
    cell.innerHTML = "Network (KB/sec)";
    newRow.appendChild(cell);
}

/*
 * Populates the table identified by id parameter with the specified data and
 * format
 *
 */
function createTable(table, info, formatter, defaultSorts, seriesIndex, headerCreator) {
    var tableRef = table[0];

    // Create header and populate it with data.titles array
    var header = tableRef.createTHead();

    // Call callback is available
    if(headerCreator) {
        headerCreator(header);
    }

    var newRow = header.insertRow(-1);
    for (var index = 0; index < info.titles.length; index++) {
        var cell = document.createElement('th');
        cell.innerHTML = info.titles[index];
        newRow.appendChild(cell);
    }

    var tBody;

    // Create overall body if defined
    if(info.overall){
        tBody = document.createElement('tbody');
        tBody.className = "tablesorter-no-sort";
        tableRef.appendChild(tBody);
        var newRow = tBody.insertRow(-1);
        var data = info.overall.data;
        for(var index=0;index < data.length; index++){
            var cell = newRow.insertCell(-1);
            cell.innerHTML = formatter ? formatter(index, data[index]): data[index];
        }
    }

    // Create regular body
    tBody = document.createElement('tbody');
    tableRef.appendChild(tBody);

    var regexp;
    if(seriesFilter) {
        regexp = new RegExp(seriesFilter, 'i');
    }
    // Populate body with data.items array
    for(var index=0; index < info.items.length; index++){
        var item = info.items[index];
        if((!regexp || filtersOnlySampleSeries && !info.supportsControllersDiscrimination || regexp.test(item.data[seriesIndex]))
                &&
                (!showControllersOnly || !info.supportsControllersDiscrimination || item.isController)){
            if(item.data.length > 0) {
                var newRow = tBody.insertRow(-1);
                for(var col=0; col < item.data.length; col++){
                    var cell = newRow.insertCell(-1);
                    cell.innerHTML = formatter ? formatter(col, item.data[col]) : item.data[col];
                }
            }
        }
    }

    // Add support of columns sort
    table.tablesorter({sortList : defaultSorts});
}

$(document).ready(function() {

    // Customize table sorter default options
    $.extend( $.tablesorter.defaults, {
        theme: 'blue',
        cssInfoBlock: "tablesorter-no-sort",
        widthFixed: true,
        widgets: ['zebra']
    });

    var data = {"OkPercent": 99.66468006112068, "KoPercent": 0.33531993887931966};
    var dataset = [
        {
            "label" : "FAIL",
            "data" : data.KoPercent,
            "color" : "#FF6347"
        },
        {
            "label" : "PASS",
            "data" : data.OkPercent,
            "color" : "#9ACD32"
        }];
    $.plot($("#flot-requests-summary"), dataset, {
        series : {
            pie : {
                show : true,
                radius : 1,
                label : {
                    show : true,
                    radius : 3 / 4,
                    formatter : function(label, series) {
                        return '<div style="font-size:8pt;text-align:center;padding:2px;color:white;">'
                            + label
                            + '<br/>'
                            + Math.round10(series.percent, -2)
                            + '%</div>';
                    },
                    background : {
                        opacity : 0.5,
                        color : '#000'
                    }
                }
            }
        },
        legend : {
            show : true
        }
    });

    // Creates APDEX table
    createTable($("#apdexTable"), {"supportsControllersDiscrimination": true, "overall": {"data": [0.9166597878385988, 500, 1500, "Total"], "isController": false}, "titles": ["Apdex", "T (Toleration threshold)", "F (Frustration threshold)", "Label"], "items": [{"data": [0.8315774565523291, 500, 1500, "02 Painel inicial"], "isController": false}, {"data": [0.9612562601266755, 500, 1500, "04 Médicos ativos"], "isController": false}, {"data": [0.928713853801495, 500, 1500, "06 Agenda do dia (RNF03)"], "isController": false}, {"data": [0.9136314077687844, 500, 1500, "05 Horários livres (RNF03)"], "isController": false}, {"data": [0.45475, 500, 1500, "01 Login"], "isController": false}, {"data": [0.9571910740981923, 500, 1500, "03 Notificações não lidas"], "isController": false}]}, function(index, item){
        switch(index){
            case 0:
                item = item.toFixed(3);
                break;
            case 1:
            case 2:
                item = formatDuration(item);
                break;
        }
        return item;
    }, [[0, 0]], 3);

    // Create statistics table
    createTable($("#statisticsTable"), {"supportsControllersDiscrimination": true, "overall": {"data": ["Total", 545151, 1828, 0.33531993887931966, 432.47360272658125, 1, 30002, 181.0, 655.9000000000015, 1866.6500000000196, 22975.650000000056, 336.86521584916574, 432.4203109851057, 154.88694937310217], "isController": false}, "titles": ["Label", "#Samples", "FAIL", "Error %", "Average", "Min", "Max", "Median", "90th pct", "95th pct", "99th pct", "Transactions/s", "Received", "Sent"], "items": [{"data": ["02 Painel inicial", 109442, 349, 0.3188903711554979, 608.6923484585462, 3, 30002, 540.0, 1899.6000000000058, 4804.0, 21526.860000000022, 67.77840878477342, 213.309360094008, 30.237350053694087], "isController": false}, {"data": ["04 Médicos ativos", 108624, 338, 0.3111651200471351, 326.7428837089401, 1, 30002, 168.0, 424.0, 1162.0, 21352.93000000001, 67.39076082000034, 96.8266778011084, 29.933982619692987], "isController": false}, {"data": ["06 Agenda do dia (RNF03)", 107826, 320, 0.2967744328826072, 391.92920074935677, 1, 30002, 223.0, 768.0, 5774.30000000001, 21134.75000000004, 67.05617865727194, 66.57519158661097, 30.965659704515563], "isController": false}, {"data": ["05 Horários livres (RNF03)", 108228, 408, 0.3769819270429094, 395.7376279705781, 1, 30002, 261.0, 764.0, 2163.0, 21099.74000000004, 67.24658572653503, 37.35156361647363, 33.15069928141815], "isController": false}, {"data": ["01 Login", 2000, 33, 1.65, 4202.735999999998, 50, 30002, 1536.5, 11043.5, 14433.149999999998, 30001.0, 1.4585487731416993, 1.4601996110597377, 0.38821825208791255], "isController": false}, {"data": ["03 Notificações não lidas", 109031, 380, 0.3485247314983812, 368.32889728609183, 1, 30002, 174.0, 474.90000000000146, 6805.700000000004, 22218.780000000035, 67.55253039309352, 18.659988079826245, 30.91824291051122], "isController": false}]}, function(index, item){
        switch(index){
            // Errors pct
            case 3:
                item = item.toFixed(2) + '%';
                break;
            // Mean
            case 4:
            // Mean
            case 7:
            // Median
            case 8:
            // Percentile 1
            case 9:
            // Percentile 2
            case 10:
            // Percentile 3
            case 11:
            // Throughput
            case 12:
            // Kbytes/s
            case 13:
            // Sent Kbytes/s
                item = item.toFixed(2);
                break;
        }
        return item;
    }, [[0, 0]], 0, summaryTableHeader);

    // Create error table
    createTable($("#errorsTable"), {"supportsControllersDiscrimination": false, "titles": ["Type of error", "Number of errors", "% in errors", "% in all samples"], "items": [{"data": ["401/Unauthorized", 1275, 69.74835886214441, 0.23388015430587122], "isController": false}, {"data": ["404/Not Found", 76, 4.157549234135668, 0.013941091550781343], "isController": false}, {"data": ["Non HTTP response code: java.net.SocketTimeoutException/Non HTTP response message: Read timed out", 477, 26.094091903719914, 0.08749869302266712], "isController": false}]}, function(index, item){
        switch(index){
            case 2:
            case 3:
                item = item.toFixed(2) + '%';
                break;
        }
        return item;
    }, [[1, 1]]);

        // Create top5 errors by sampler
    createTable($("#top5ErrorsBySamplerTable"), {"supportsControllersDiscrimination": false, "overall": {"data": ["Total", 545151, 1828, "401/Unauthorized", 1275, "Non HTTP response code: java.net.SocketTimeoutException/Non HTTP response message: Read timed out", 477, "404/Not Found", 76, "", "", "", ""], "isController": false}, "titles": ["Sample", "#Samples", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors"], "items": [{"data": ["02 Painel inicial", 109442, 349, "401/Unauthorized", 267, "Non HTTP response code: java.net.SocketTimeoutException/Non HTTP response message: Read timed out", 82, "", "", "", "", "", ""], "isController": false}, {"data": ["04 Médicos ativos", 108624, 338, "401/Unauthorized", 254, "Non HTTP response code: java.net.SocketTimeoutException/Non HTTP response message: Read timed out", 84, "", "", "", "", "", ""], "isController": false}, {"data": ["06 Agenda do dia (RNF03)", 107826, 320, "401/Unauthorized", 243, "Non HTTP response code: java.net.SocketTimeoutException/Non HTTP response message: Read timed out", 77, "", "", "", "", "", ""], "isController": false}, {"data": ["05 Horários livres (RNF03)", 108228, 408, "401/Unauthorized", 249, "Non HTTP response code: java.net.SocketTimeoutException/Non HTTP response message: Read timed out", 83, "404/Not Found", 76, "", "", "", ""], "isController": false}, {"data": ["01 Login", 2000, 33, "Non HTTP response code: java.net.SocketTimeoutException/Non HTTP response message: Read timed out", 33, "", "", "", "", "", "", "", ""], "isController": false}, {"data": ["03 Notificações não lidas", 109031, 380, "401/Unauthorized", 262, "Non HTTP response code: java.net.SocketTimeoutException/Non HTTP response message: Read timed out", 118, "", "", "", "", "", ""], "isController": false}]}, function(index, item){
        return item;
    }, [[0, 0]], 0);

});
