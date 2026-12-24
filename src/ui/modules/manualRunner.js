(function (global) {
  function createManualRunnerModule({
    elements,
    express,
    getActiveApiCallResultTab,
    setActiveApiCallResultTab,
    onToggleApiCallResult,
    resetApiCallResult,
    runAssertions,
    renderApiCallResult,
    syncApiCallPanelVisibility,
    stopSpyBeforeExecute,
    setLaunchButtonState,
    getLatestApiCallOutput,
    browserConnectTimeoutMs,
    browserConnectPollMs,
  }) {
    let lastApiExecutionSource = 'manual';

    const getSelectedManualKeyword = () =>
      String(elements.testKeyword?.value || '').trim().toLowerCase();

    const setExecutionSource = source => {
      lastApiExecutionSource = source === 'api' ? 'api' : 'manual';
    };

    const getExecutionSource = () => lastApiExecutionSource;

    const handleKeywordChange = event => {
      console.log(event.target.value);
      resetApiCallResult();
    };

    const handleValueInput = () => {
      if (getSelectedManualKeyword() !== 'apicall') return;
      if (String(elements.testValue?.value || '').trim() === '') {
        resetApiCallResult();
      } else {
        syncApiCallPanelVisibility();
      }
    };

    const BROWSER_SESSION_KEYWORDS = [
      'launchbrowser',
      'launchdebugbrowser',
      'debugbrowser',
      'connectbrowser',
    ];
    const BROWSER_CONNECT_TIMEOUT_MS = Number.isFinite(browserConnectTimeoutMs)
      ? Number(browserConnectTimeoutMs)
      : 60000;
    const BROWSER_CONNECT_POLL_MS = Number.isFinite(browserConnectPollMs)
      ? Number(browserConnectPollMs)
      : 300;

    const setExecuteBusy = busy => {
      const button = elements.testExecute;
      if (!button) return;
      button.disabled = !!busy;
      button.textContent = busy ? 'Connecting…' : 'Execute';
    };

    // The debug browser window appears long before its WebDriver session exists.
    const waitForBrowserSessionReady = async () => {
      const startedAt = Date.now();
      while (Date.now() - startedAt < BROWSER_CONNECT_TIMEOUT_MS) {
        const status = await Promise.resolve(express.getBrowserSessionStatus?.()).catch(() => null);
        if (status?.active) return true;
        await new Promise(resolve => setTimeout(resolve, BROWSER_CONNECT_POLL_MS));
      }
      return false;
    };

    const handleExecute = async () => {
      const keyword = String(elements.testKeyword?.value || '').toLowerCase();
      const locator = String(elements.testLocator?.value || '');
      const value = String(elements.testValue?.value || '');
      const allowEmptyLocator = [
        'closebrowser',
        'apicall',
        'sendkey',
        'switchtoiframe',
        'switchtodom',
        'wait',
        'issuealias',
        'waitaliasemail',
        'emailsandboxissuealias',
        'emailissuealias',
        'emailsandboxwaitextract',
        'emailwaitextract',
        'launchbrowser',
        'launchdebugbrowser',
        'debugbrowser',
        'connectbrowser',
      ];
      console.log('[manual-runner-ui] execute request', {
        keyword,
        locator,
        value,
      });
      if (!locator.trim() && !allowEmptyLocator.includes(keyword)) {
        console.log('[manual-runner-ui] blocked execute: locator required for keyword', keyword);
        return;
      }
      stopSpyBeforeExecute?.();
      resetApiCallResult();
      setExecutionSource('manual');
      const isBrowserSessionKeyword = BROWSER_SESSION_KEYWORDS.includes(keyword);
      if (isBrowserSessionKeyword) {
        setExecuteBusy(true);
      }
      let executeError = null;
      try {
        await express.testExecute(locator, elements.testKeyword?.value, value, '');
      } catch (error) {
        executeError = error;
        console.log('[manual-runner-ui] execute failed', error?.message || error);
      } finally {
        if (isBrowserSessionKeyword) {
          const ready = !executeError && await waitForBrowserSessionReady();
          setExecuteBusy(false);
          setLaunchButtonState(ready);
          if (!ready && elements.testOutput) {
            elements.testOutput.value = executeError
              ? `Browser launch failed: ${executeError.message || executeError}`
              : 'Browser did not connect. Check the command output and try again.';
          }
        } else if (keyword === 'closebrowser') {
          setLaunchButtonState(false);
        }
      }
    };

    const handleApiCallTabClick = button => {
      const selectedTab = button.getAttribute('data-tab') || 'json';
      setActiveApiCallResultTab(selectedTab);
      elements.apiCallTabButtons.forEach(tabButton =>
        tabButton.classList.toggle('active', tabButton === button),
      );
      renderApiCallResult(
        getLatestApiCallOutput() || elements.testOutput?.value || '',
        elements.testExpectedOutput?.value || '',
        {
          evaluateAssertions: !!elements.apiCallAssertionList?.children?.length,
        },
      );
    };

    const handleRunAssertions = () => {
      if (!getLatestApiCallOutput() && !elements.testOutput?.value) {
        return;
      }
      runAssertions(elements.testExpectedOutput?.value || '');
    };

    const init = () => {
      elements.toggleApiCallResultBtn?.addEventListener('click', () => {
        onToggleApiCallResult?.();
      });

      elements.resetApiCallResultBtn?.addEventListener('click', () => {
        resetApiCallResult();
      });

      elements.testKeyword?.addEventListener('change', handleKeywordChange);
      elements.testValue?.addEventListener('input', handleValueInput);
      elements.testExecute?.addEventListener('click', handleExecute);

      elements.apiCallTabButtons?.forEach(button => {
        button.addEventListener('click', () => handleApiCallTabClick(button));
      });

      elements.runApiAssertionsBtn?.addEventListener('click', handleRunAssertions);
    };

    return {
      getExecutionSource,
      getSelectedManualKeyword,
      init,
      setExecutionSource,
    };
  }

  global.createManualRunnerModule = createManualRunnerModule;
})(window);
