(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.qaRecorderSave = factory();
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    function toPositiveInt(value) {
        const number = Number(value);
        return Number.isInteger(number) && number > 0 ? number : 0;
    }

    function createUuid() {
        try {
            if (typeof crypto !== 'undefined' && crypto && typeof crypto.randomUUID === 'function') {
                return crypto.randomUUID();
            }
        } catch (_) {}
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, char => {
            const random = Math.random() * 16 | 0;
            const value = char === 'x' ? random : (random & 0x3 | 0x8);
            return value.toString(16);
        });
    }

    function describeFailure(result, fallback) {
        if (!result) return fallback || 'Request failed.';
        let message = String(result.error || result.message || fallback || 'Request failed.');
        const errors = result.errors || result.validation;
        if (errors && typeof errors === 'object' && !Array.isArray(errors)) {
            const details = Object.entries(errors)
                .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(', ') : String(value)}`)
                .filter(Boolean)
                .join('; ');
            if (details) message += ` (${details})`;
        } else if (Array.isArray(errors) && errors.length) {
            message += ` (${errors.join('; ')})`;
        }
        return message;
    }

    function normalizeSavedSteps(rawSteps) {
        const list = Array.isArray(rawSteps) ? rawSteps : [];
        return list.map((item, index) => {
            const source = item && typeof item === 'object' ? item : {};
            const id = toPositiveInt(source.id ?? source.component_step_id ?? source.componentStepId ?? source.step_id);
            const displayId = toPositiveInt(source.display_id ?? source.displayId ?? source.display ?? (index + 1));
            return {
                id,
                display_id: displayId || index + 1,
                description: String(source.description || ''),
                raw: source,
            };
        }).filter(item => item.id > 0);
    }

    function extractComponentData(result) {
        const root = result && typeof result === 'object' ? result : {};
        const candidate = root.component || (root.data && root.data.component) || root.data || root;
        const component = candidate && candidate.component && typeof candidate.component === 'object'
            ? candidate.component
            : candidate;
        const id = toPositiveInt(component && (component.id ?? component.component_id ?? component.componentId));
        const rawSteps = component && (
            component.steps
            || component.component_steps
            || component.componentSteps
            || (component.data && component.data.steps)
        );
        return {
            component: component && typeof component === 'object' ? component : null,
            id,
            steps: normalizeSavedSteps(rawSteps),
        };
    }

    function applySavedSteps(steps, savedSteps) {
        const list = Array.isArray(steps) ? steps : [];
        const saved = Array.isArray(savedSteps) ? savedSteps : [];
        if (!list.length) return true;
        const used = new Set();
        let matchedAll = true;
        list.forEach((step, index) => {
            if (!step) {
                matchedAll = false;
                return;
            }
            const desiredDisplay = toPositiveInt(step.display_id) || index + 1;
            let matchIndex = saved.findIndex((item, i) => !used.has(i) && item && item.id > 0 && item.display_id === desiredDisplay);
            if (matchIndex < 0) {
                matchIndex = saved.findIndex((item, i) => !used.has(i) && item && item.id > 0 && item.display_id === index + 1);
            }
            if (matchIndex < 0) {
                matchIndex = saved.findIndex((item, i) => !used.has(i) && item && item.id > 0);
            }
            if (matchIndex >= 0) {
                const savedStep = saved[matchIndex];
                used.add(matchIndex);
                step.componentStepId = savedStep.id;
                step.display_id = toPositiveInt(savedStep.display_id) || index + 1;
            } else {
                matchedAll = false;
            }
        });
        return matchedAll;
    }

    function chooseTestState(states) {
        const list = (Array.isArray(states) ? states : [])
            .map(state => {
                const source = state && typeof state === 'object' ? state : {};
                return {
                    id: toPositiveInt(source.id ?? source.test_state_id ?? source.state_id),
                    name: String(source.name ?? source.state ?? source.label ?? '').trim(),
                    raw: source,
                };
            })
            .filter(state => state.id > 0);
        if (!list.length) return null;
        const preferred = ['design', 'ready', 'draft', 'new', 'open', 'active'];
        for (const name of preferred) {
            const match = list.find(state => state.name.toLowerCase() === name);
            if (match) return match;
        }
        return list[0];
    }

    function buildTestSuitePayload(options) {
        const input = options || {};
        const title = String(input.title || '').trim();
        const projectId = toPositiveInt(input.projectId);
        const componentId = toPositiveInt(input.componentId);
        const stateId = toPositiveInt(input.stateId);
        const sessionId = String(input.sessionId || '').trim();
        const payload = {
            details: {
                title,
                test_state_id: stateId,
                test_suite_type: 2,
                comment: '',
                kba_ready: false,
                training_ready: false,
                release_notes_ready: false,
                folder_path_id: null,
                project_id: projectId || null,
                azure_iteration_path: null,
                priority: null,
                story_id: null,
                test_title: title,
                overview: '',
                tags: null,
            },
            designed_components: [{
                component_id: componentId,
                project_id: projectId || null,
                sort_order: 1,
                datasets: [],
            }],
        };
        if (sessionId) payload.new_test_edit_session = sessionId;
        return payload;
    }

    function extractTestSuiteData(result, sourceComponentId) {
        const root = result && typeof result === 'object' ? result : {};
        const candidate = root.testSuite || (root.data && root.data.testSuite) || root.data || root;
        const testSuite = candidate && candidate.testSuite && typeof candidate.testSuite === 'object'
            ? candidate.testSuite
            : candidate;
        const testDesignId = toPositiveInt(root.testSuiteId)
            || toPositiveInt(testSuite && (testSuite.id ?? testSuite.test_design_id ?? testSuite.testDesignId));
        const rawComponents = testSuite && (
            testSuite.components
            || testSuite.test_components
            || testSuite.testComponents
        );
        const components = (Array.isArray(rawComponents) ? rawComponents : []).map(item => {
            const source = item && typeof item === 'object' ? item : {};
            return {
                id: toPositiveInt(source.id ?? source.test_component_id ?? source.testComponentId),
                component_id: toPositiveInt(source.component_id ?? source.componentId),
                raw: source,
            };
        }).filter(item => item.id > 0);
        const wantedComponentId = toPositiveInt(sourceComponentId);
        let testComponentId = 0;
        if (wantedComponentId) {
            const match = components.find(item => item.component_id === wantedComponentId);
            if (match) testComponentId = match.id;
        }
        if (!testComponentId && components.length) testComponentId = components[0].id;
        return {
            testSuite: testSuite && typeof testSuite === 'object' ? testSuite : null,
            testDesignId,
            testComponentId,
            components,
        };
    }

    function buildDatasetPayload(steps, mapper) {
        const list = Array.isArray(steps) ? steps : [];
        const saved = list.map((step, index) => ({
            id: toPositiveInt(step && step.componentStepId),
            display_id: toPositiveInt(step && step.display_id) || index + 1,
        }));
        let datasetSteps = [];
        if (mapper && typeof mapper.toDatasetSteps === 'function') {
            datasetSteps = mapper.toDatasetSteps(list, saved);
        } else {
            datasetSteps = list.map((step, index) => ({
                display_id: saved[index].display_id,
                id: saved[index].id,
                value: step && step.value != null ? String(step.value) : '',
            })).filter(item => item.id > 0);
        }
        const normalized = (Array.isArray(datasetSteps) ? datasetSteps : []).map((item, index) => ({
            display_id: toPositiveInt(item && item.display_id) || index + 1,
            id: toPositiveInt(item && item.id),
            value: item && item.value != null ? String(item.value) : '',
        })).filter(item => item.id > 0);
        return [{
            scenario: '',
            status: true,
            steps: normalized,
        }];
    }

    async function cleanupCreatedTest(api, testDesignId, sessionId) {
        const outcome = { released: false, deleted: false, cleaned: false, errors: [] };
        const id = toPositiveInt(testDesignId);
        if (!api || !id) return outcome;
        if (typeof api.releaseTestEditSession === 'function') {
            try {
                const result = await api.releaseTestEditSession(id, sessionId);
                outcome.released = !!(result && result.ok);
                if (!outcome.released) outcome.errors.push(`release: ${describeFailure(result, 'failed')}`);
            } catch (error) {
                outcome.errors.push(`release: ${String(error && error.message || error)}`);
            }
        }
        if (typeof api.deleteTestSuite === 'function') {
            try {
                const result = await api.deleteTestSuite(id);
                outcome.deleted = !!(result && result.ok);
                if (!outcome.deleted) outcome.errors.push(`delete: ${describeFailure(result, 'failed')}`);
            } catch (error) {
                outcome.errors.push(`delete: ${String(error && error.message || error)}`);
            }
        }
        outcome.cleaned = outcome.deleted;
        return outcome;
    }

    async function saveToQaFastTrack(options) {
        const input = options || {};
        const api = input.api;
        const mapper = input.mapper;
        const preview = input.preview;
        const steps = Array.isArray(input.steps) ? input.steps : [];
        const report = typeof input.onProgress === 'function' ? input.onProgress : () => {};
        const makeUuid = typeof input.uuid === 'function' ? input.uuid : createUuid;
        const result = {
            ok: false,
            mode: preview && preview.mode === 'component-test' ? 'component-test' : 'component',
            componentId: toPositiveInt(input.componentId) || null,
            componentSaved: false,
            testCreated: false,
            partial: false,
        };
        if (!preview || !preview.ok) {
            result.error = 'Validation failed.';
            result.errors = (preview && preview.errors) || [];
            return result;
        }
        if (!api) {
            result.error = 'QA FastTrack API is unavailable.';
            return result;
        }
        if (!steps.length) {
            result.error = 'Record at least one step before saving.';
            return result;
        }
        try {
            const componentPayload = preview.component || {};
            report('Saving component…');
            let componentResult;
            try {
                if (result.componentId) {
                    componentResult = await api.updateComponent(result.componentId, componentPayload);
                    if (componentResult && !componentResult.ok && Number(componentResult.status) === 404) {
                        result.componentId = null;
                        componentResult = await api.createComponent(componentPayload);
                    }
                } else {
                    componentResult = await api.createComponent(componentPayload);
                }
            } catch (error) {
                componentResult = { ok: false, error: String(error && error.message || error) };
            }
            if (!componentResult || !componentResult.ok) {
                result.error = `Component save failed: ${describeFailure(componentResult, 'Component save failed.')}`;
                return result;
            }

            let parsed = extractComponentData(componentResult);
            if (!parsed.id) {
                result.error = 'Component save succeeded, but the server did not return a component id.';
                result.partial = true;
                return result;
            }
            result.componentId = parsed.id;
            result.component = parsed.component;
            result.componentSaved = true;

            let savedSteps = parsed.steps;
            let componentsMatched = applySavedSteps(steps, savedSteps);
            if (!componentsMatched && typeof api.getComponent === 'function') {
                try {
                    const detail = await api.getComponent(parsed.id);
                    const fetched = extractComponentData(detail);
                    if (fetched && fetched.steps && fetched.steps.length) {
                        savedSteps = fetched.steps;
                        result.component = fetched.component || result.component;
                        componentsMatched = applySavedSteps(steps, savedSteps);
                    }
                } catch (_) {}
            }
            result.savedSteps = savedSteps;
            if (!componentsMatched) {
                result.error = 'Component saved, but saved step IDs were not returned; cannot create a standalone test.';
                result.partial = true;
                return result;
            }
            if (result.mode !== 'component-test') {
                result.ok = true;
                result.partial = false;
                report('Component saved.');
                return result;
            }

            report('Loading test states…');
            let statesResult;
            try {
                statesResult = await api.testSuiteStates();
            } catch (error) {
                statesResult = { ok: false, error: String(error && error.message || error) };
            }
            if (!statesResult || !statesResult.ok) {
                result.error = `Component saved, but test states could not be loaded: ${describeFailure(statesResult, 'Test states failed.')}`;
                result.partial = true;
                return result;
            }
            const state = chooseTestState(statesResult.states || statesResult.data || []);
            if (!state) {
                result.error = 'Component saved, but no QA FastTrack test state is available.';
                result.partial = true;
                return result;
            }
            result.testState = { id: state.id, name: state.name };

            const datasetPayload = buildDatasetPayload(steps, mapper);
            if (!datasetPayload[0] || datasetPayload[0].steps.length !== steps.length) {
                result.error = 'Component saved, but not all saved step IDs are available for dataset values.';
                result.partial = true;
                return result;
            }

            const sessionId = String(makeUuid() || '');
            const title = (preview.standaloneTest && preview.standaloneTest.title)
                || `${componentPayload.name || 'Recorded'} standalone test`;
            const suitePayload = buildTestSuitePayload({
                title,
                stateId: state.id,
                projectId: input.projectId != null ? input.projectId : componentPayload.project_id,
                componentId: result.componentId,
                sessionId,
            });

            report('Creating standalone test…');
            let createResult;
            try {
                createResult = await api.createTestSuite(suitePayload);
            } catch (error) {
                createResult = { ok: false, error: String(error && error.message || error) };
            }
            if (!createResult || !createResult.ok) {
                result.error = `Component saved, but standalone test creation failed: ${describeFailure(createResult, 'Test creation failed.')}`;
                result.partial = true;
                return result;
            }

            const testInfo = extractTestSuiteData(createResult, result.componentId);
            if (!testInfo.testDesignId) {
                result.error = 'Component saved, but standalone test creation did not return a test id.';
                result.partial = true;
                return result;
            }
            result.testDesignId = testInfo.testDesignId;
            let testComponentId = testInfo.testComponentId;
            if (!testComponentId && typeof api.getTestSuite === 'function') {
                try {
                    const detail = await api.getTestSuite(testInfo.testDesignId);
                    const fetched = extractTestSuiteData(detail, result.componentId);
                    if (fetched.testComponentId) testComponentId = fetched.testComponentId;
                } catch (_) {}
            }
            if (!testComponentId) {
                const cleanup = await cleanupCreatedTest(api, result.testDesignId, sessionId);
                result.cleanup = cleanup;
                result.error = `Component saved, but standalone test component id was not returned${cleanup.cleaned
                    ? '; the empty test was removed.'
                    : `; test #${result.testDesignId} remains without dataset values.`}`;
                result.partial = !cleanup.cleaned;
                return result;
            }
            result.testComponentId = testComponentId;

            report('Saving dataset values…');
            let datasetResult;
            try {
                datasetResult = await api.saveComponentDatasets(
                    result.testDesignId,
                    testComponentId,
                    datasetPayload,
                    { testEditSessions: { [String(result.testDesignId)]: sessionId } }
                );
            } catch (error) {
                datasetResult = { ok: false, error: String(error && error.message || error) };
            }
            if (datasetResult && datasetResult.ok) {
                result.datasets = datasetResult.datasets || datasetPayload;
                result.testCreated = true;
                result.ok = true;
                result.partial = false;
                report('Saved to QA FastTrack.');
                if (typeof api.releaseTestEditSession === 'function') {
                    try { await api.releaseTestEditSession(result.testDesignId, sessionId); } catch (_) {}
                }
                return result;
            }

            const cleanup = await cleanupCreatedTest(api, result.testDesignId, sessionId);
            result.cleanup = cleanup;
            result.testRemoved = cleanup.cleaned;
            const reason = describeFailure(datasetResult, 'Dataset save failed.').replace(/[.\s]+$/, '');
            result.error = `Component saved, but dataset values failed to save: ${reason}.`
                + (cleanup.cleaned
                    ? ` The empty test #${result.testDesignId} was cleaned up.`
                    : ` Test #${result.testDesignId} remains without dataset values.`);
            result.partial = !cleanup.cleaned;
            return result;
        } catch (error) {
            result.error = String(error && error.message || error);
            result.partial = !!result.componentSaved;
            return result;
        }
    }

    return {
        toPositiveInt,
        createUuid,
        describeFailure,
        normalizeSavedSteps,
        extractComponentData,
        applySavedSteps,
        chooseTestState,
        buildTestSuitePayload,
        extractTestSuiteData,
        buildDatasetPayload,
        cleanupCreatedTest,
        saveToQaFastTrack,
    };
});
