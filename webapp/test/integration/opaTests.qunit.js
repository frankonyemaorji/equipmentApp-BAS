sap.ui.require(
    [
        'sap/fe/test/JourneyRunner',
        'sap/de/demo/equipmentapp/test/integration/FirstJourney',
		'sap/de/demo/equipmentapp/test/integration/pages/EquipmentMain'
    ],
    function(JourneyRunner, opaJourney, EquipmentMain) {
        'use strict';
        var JourneyRunner = new JourneyRunner({
            // start index.html in web folder
            launchUrl: sap.ui.require.toUrl('sap/de/demo/equipmentapp') + '/index.html'
        });

       
        JourneyRunner.run(
            {
                pages: { 
					onTheEquipmentMain: EquipmentMain
                }
            },
            opaJourney.run
        );
    }
);