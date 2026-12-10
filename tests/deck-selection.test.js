const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const controllerPath = path.join(root, 'qml', 'CSI', 'X1MK3');
const setup = fs.readFileSync(path.join(controllerPath, 'X1MK3DeviceSetup.qml'), 'utf8');
const deck = fs.readFileSync(path.join(controllerPath, 'X1MK3Deck.qml'), 'utf8');
const mixer = fs.readFileSync(path.join(controllerPath, 'X1MK3FXSectionSide.qml'), 'utf8');

function execute(name, args, context = {}) {
    const match = setup.match(new RegExp('function ' + name + '\\(([^)]*)\\)\\s*\\{([^}]+)\\}'));
    assert.ok(match, 'Missing function: ' + name);
    return vm.runInNewContext('(function(' + match[1] + ') {' + match[2] + '})(...args)', {
        primaryFxUnit: selected => execute('primaryFxUnit', [selected], context),
        selectDeck: (selected, step, occupied) => execute('selectDeck', [selected, step, occupied], context),
        ...context,
        args
    });
}

test('both arrow directions skip deck and FX conflicts in both FX modes', () => {
    for (const side of ['left', 'right']) {
        for (const arrow of ['left', 'right']) {
            const direction = arrow === 'left' ? -1 : 1;
            const binding = 'from: "%surface%.' + side + '.assign.' + arrow + '"';
            const start = setup.indexOf(binding);
            assert.notEqual(start, -1);
            const handler = setup.slice(start).match(/onPress: ([^\r\n}]+)/)[1];
            for (let current = 1; current <= 4; current++) {
                for (let other = 1; other <= 4; other++) {
                    if (current === other) continue;
                    for (const units of [2, 4]) {
                        const otherSide = side === 'left' ? 'right' : 'left';
                        const fxContext = { fxMode: { value: units }, FxMode: { TwoFxUnits: 2, FourFxUnits: 4 } };
                        const fxUnit = selected => units === 4 ? selected : ((selected - 1) % 2) + 1;
                        const context = {
                            leftDeckProp: { value: side === 'left' ? current : other },
                            rightDeckProp: { value: side === 'right' ? current : other },
                            module: {
                                leftDeckIdx: side === 'left' ? current : other,
                                rightDeckIdx: side === 'right' ? current : other,
                                selectDeck: (selected, step, occupied) => execute('selectDeck', [selected, step, occupied], fxContext)
                            }
                        };
                        const available = direction === 1 ? [1, 2, 3, 4] : [4, 3, 2, 1];
                        const position = available.indexOf(current);
                        const expected = available.slice(position + 1).concat(available.slice(0, position))
                            .find(candidate => candidate !== other && fxUnit(candidate) !== fxUnit(other));
                        vm.runInNewContext(handler, context);
                        assert.equal(context[side + 'DeckProp'].value, expected);
                        assert.notEqual(context[side + 'DeckProp'].value, other);
                        assert.notEqual(fxUnit(context[side + 'DeckProp'].value), fxUnit(other));
                        assert.notEqual(execute('secondaryFxUnit', [context[side + 'DeckProp'].value]), execute('secondaryFxUnit', [other]));
                        assert.equal(context[otherSide + 'DeckProp'].value, other);
                    }
                }
            }
        }
    }
});

test('FX mode changes repair conflicts without changing the left deck', () => {
    assert.match(setup, /onValueChanged: module\.ensureDistinctFxUnits\(\)/);
    for (const units of [2, 4]) {
        for (let left = 1; left <= 4; left++) {
            for (let right = 1; right <= 4; right++) {
                if (left === right) continue;
                const context = {
                    fxMode: { value: units },
                    FxMode: { TwoFxUnits: 2, FourFxUnits: 4 },
                    module: { leftDeckIdx: left, rightDeckIdx: right },
                    leftDeckProp: { value: left },
                    rightDeckProp: { value: right }
                };
                execute('ensureDistinctFxUnits', [], context);
                const conflict = units === 2 && left % 2 === right % 2;
                assert.equal(context.rightDeckProp.value, conflict ? (right % 4) + 1 : right);
                assert.equal(context.leftDeckProp.value, left);
                assert.notEqual(context.rightDeckProp.value, left);
                if (units === 2) assert.notEqual(context.rightDeckProp.value % 2, left % 2);
            }
        }
    }
});

test('reload skips setup and restores A/B', () => {
    const context = {
        leftDeckProp: { value: 4 },
        rightDeckProp: { value: 3 },
        deviceSetupStateProp: { value: 0 },
        DeviceSetupState: { assigned: 2 }
    };
    execute('reset', [], context);
    assert.equal(context.leftDeckProp.value, 1);
    assert.equal(context.rightDeckProp.value, 2);
    assert.equal(context.deviceSetupStateProp.value, 2);
    assert.match(setup, /value: DeviceSetupState\.assigned/);
    assert.doesNotMatch(setup, /DeviceSetupState\.(unassigned|just_assigned)/);
});

test('FX selection follows the deck in two- and four-unit modes', () => {
    for (let selected = 1; selected <= 4; selected++) {
        for (const units of [2, 4]) {
            const context = { fxMode: { value: units }, FxMode: { FourFxUnits: 4 } };
            assert.equal(execute('primaryFxUnit', [selected], context), units === 4 ? selected : ((selected - 1) % 2) + 1);
        }
        assert.equal(execute('secondaryFxUnit', [selected]), ((selected + 1) % 4) + 1);
    }
});

test('deck arrows have no competing FX routes and deck controls remain bound', () => {
    assert.doesNotMatch(deck, /%surface%\.assign\./);
    assert.match(deck, /X1MK3TransportButtons\s*\{[^}]*deckIdx: module\.deckIdx/);
    assert.match(deck, /X1MK3HotcueButtons\s*\{[^}]*deckIdx: module\.deckIdx/);
    assert.ok(deck.includes('"app.traktor.decks." + module.deckIdx + ".load.selected"'));
    assert.ok(mixer.includes('"app.traktor.decks." + module.deckIdx + ".track.key.adjust"'));
    for (let selected = 1; selected <= 4; selected++) {
        assert.ok(mixer.includes('(module.deckIdx == ' + selected + ')'));
        assert.ok(mixer.includes('"app.traktor.mixer.channels.' + selected + '.eq.high"'));
        assert.ok(mixer.includes('"app.traktor.decks.' + selected + '.track.key.lock_enabled"'));
    }
});

test('mixer stem adapters have fixed targets and activate only for the selected deck', () => {
    const stemSection = mixer.split('// --- Mixer Mode: Stem Volume (default) ---')[1]
        .split('// --- Mixer Mode: EQ + Volume (shift held) ---')[0];
    const groups = [...stemSection.matchAll(/WiresGroup\s*\{([\s\S]*?)\n  \}/g)];
    assert.equal(groups.length, 4, 'Each deck needs its own fixed-path stem group');
    for (let selected = 1; selected <= 4; selected++) {
        for (const active of [false, true]) {
            for (const shift of [false, true]) {
                for (const layer of [0, 1, 2]) {
                    const enabled = groups.filter(group => vm.runInNewContext(group[1].match(/enabled: ([^\r\n]+)/)[1], {
                        module: { active, shift, layer, deckIdx: selected },
                        FXSectionLayer: { mixer: 2 }
                    }));
                    const shouldActivate = active && !shift && layer === 2;
                    assert.equal(enabled.length, shouldActivate ? 1 : 0);
                    if (!shouldActivate) continue;
                    for (let stem = 1; stem <= 4; stem++) {
                        const prefix = 'app.traktor.decks.' + selected + '.stems.' + stem;
                        const colorId = 'deck' + selected + 'StemColor' + stem;
                        assert.ok(enabled[0][1].includes('from: "softtakeover' + stem + '.output"; to: ValuePropertyAdapter { path: "' + prefix + '.volume"; ignoreEvents: PinEvent.WireEnabled | PinEvent.WireDisabled'));
                        assert.ok(enabled[0][1].includes('from: "%surface%.buttons.' + stem + '"; to: TogglePropertyAdapter { path: "' + prefix + '.muted"; color: ' + colorId + '.value; invertBrightness: true'));
                        assert.ok(mixer.includes('AppProperty { id: ' + colorId + '; path: "' + prefix + '.color_id" }'));
                    }
                    assert.doesNotMatch(enabled[0][1], /path: "app\.traktor\.decks\." \+/);
                }
            }
        }
    }
});