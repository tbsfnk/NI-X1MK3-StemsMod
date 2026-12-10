import CSI 1.0

import "Defines"

Module
{
  id: module
  property string surface: ""
  property string propertiesPath: ""
  property alias state: deviceSetupStateProp.value

  readonly property int leftDeckIdx: leftDeckProp.value
  readonly property int rightDeckIdx: rightDeckProp.value

  readonly property int leftPrimaryFxIdx: primaryFxUnit(leftDeckIdx)
  readonly property int rightPrimaryFxIdx: primaryFxUnit(rightDeckIdx)
  readonly property int leftSecondaryFxIdx: secondaryFxUnit(leftDeckIdx)
  readonly property int rightSecondaryFxIdx: secondaryFxUnit(rightDeckIdx)

  AppProperty { id: fxMode; path: "app.traktor.fx.4fx_units"; onValueChanged: module.ensureDistinctFxUnits() }

  function primaryFxUnit(deck)
  {
    return fxMode.value == FxMode.FourFxUnits ? deck : ((deck - 1) % 2) + 1;
  }

  function secondaryFxUnit(deck)
  {
    return ((deck + 1) % 4) + 1;
  }

  function selectDeck(currentDeck, direction, otherDeck)
  {
    var nextDeck = ((currentDeck - 1 + direction + 4) % 4) + 1;
    while (primaryFxUnit(nextDeck) === primaryFxUnit(otherDeck))
      nextDeck = ((nextDeck - 1 + direction + 4) % 4) + 1;
    return nextDeck;
  }

  function ensureDistinctFxUnits()
  {
    if (fxMode.value == FxMode.TwoFxUnits && module.leftDeckIdx > 0 && module.rightDeckIdx > 0 &&
        primaryFxUnit(module.leftDeckIdx) === primaryFxUnit(module.rightDeckIdx))
      rightDeckProp.value = selectDeck(module.rightDeckIdx, 1, module.leftDeckIdx);
  }

  function reset()
  {
    leftDeckProp.value = 1;
    rightDeckProp.value = 2;
    deviceSetupStateProp.value = DeviceSetupState.assigned;
  }

  MappingPropertyDescriptor {
    id: leftDeckProp
    type: MappingPropertyDescriptor.Integer
    path: module.propertiesPath + ".selected_left_deck"
    value: 1
    min: 1
    max: 4
  }

  MappingPropertyDescriptor {
    id: rightDeckProp
    type: MappingPropertyDescriptor.Integer
    path: module.propertiesPath + ".selected_right_deck"
    value: 2
    min: 1
    max: 4
  }

  MappingPropertyDescriptor {
    id: deviceSetupStateProp
    type: MappingPropertyDescriptor.Integer
    path: module.propertiesPath + ".device_setup_state"
    value: DeviceSetupState.assigned
    min: DeviceSetupState.assigned
    max: DeviceSetupState.assigned
  }

  WiresGroup
  {
    enabled: module.state == DeviceSetupState.assigned

    Wire {
      from: "%surface%.left.assign.left"
      to: ButtonScriptAdapter { onPress: leftDeckProp.value = module.selectDeck(module.leftDeckIdx, -1, module.rightDeckIdx) }
    }
    Wire {
      from: "%surface%.left.assign.right"
      to: ButtonScriptAdapter { onPress: leftDeckProp.value = module.selectDeck(module.leftDeckIdx, 1, module.rightDeckIdx) }
    }
    Wire {
      from: "%surface%.right.assign.left"
      to: ButtonScriptAdapter { onPress: rightDeckProp.value = module.selectDeck(module.rightDeckIdx, -1, module.leftDeckIdx) }
    }
    Wire {
      from: "%surface%.right.assign.right"
      to: ButtonScriptAdapter { onPress: rightDeckProp.value = module.selectDeck(module.rightDeckIdx, 1, module.leftDeckIdx) }
    }
  }
}