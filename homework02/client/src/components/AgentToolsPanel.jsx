import { useEffect, useMemo, useRef, useState } from 'react';
import { useEvidenceWebMCP } from '../tools/useEvidenceWebMCP.jsx';
import { createDraftToolDefinition, createReadToolDefinitions } from '../tools/definitions.js';
import { useConsentRequest } from '../state/ConsentContext.jsx';

export default function AgentToolsPanel() {
  const webmcp = useEvidenceWebMCP();
  const requestApproval = useConsentRequest();
  const definitions = useMemo(() => [
    ...createReadToolDefinitions(),
    createDraftToolDefinition(requestApproval),
  ], [requestApproval]);
  const [selectedName, setSelectedName] = useState(definitions[0].name);
  const [input, setInput] = useState('{\n  "reelId": "000000000000000000000000"\n}');
  const [result, setResult] = useState(null);
  const [running, setRunning] = useState(false);
  const requestController = useRef(null);
  const status = [webmcp.telemetry, webmcp.timeline, webmcp.draft];
  const selected = definitions.find((tool) => tool.name === selectedName);

  useEffect(() => () => requestController.current?.abort(), []);

  async function runTool(event) {
    event.preventDefault();
    setRunning(true);
    setResult(null);
    requestController.current?.abort();
    const controller = new AbortController();
    requestController.current = controller;
    try {
      const parsed = JSON.parse(input);
      const output = await selected.execute(parsed, { signal: controller.signal });
      setResult(output);
    } catch (error) {
      setResult({ error: error.message || 'The tool request failed.' });
    } finally {
      if (requestController.current === controller) requestController.current = null;
      setRunning(false);
    }
  }

  return (
    <section className="tool-panel" aria-labelledby="agent-heading">
      <div className="tool-panel-heading">
        <div><p className="eyebrow">HUMAN-CONTROLLED</p><h2 id="agent-heading">Agent tools</h2></div>
        <p className="webmcp-status" role="status">
          {webmcp.telemetry.supported
            ? status.every((tool) => tool.registered) ? 'WebMCP tools registered' : 'Registering WebMCP tools…'
            : 'Native WebMCP unavailable in this browser'}
        </p>
      </div>
      <p className="tool-intro">Two read-only tools expose evidence with provenance. The manual panel tests the same handlers; it is not a native browser agent.</p>
      <form className="tool-form" onSubmit={runTool}>
        <label>Tool
          <select value={selectedName} onChange={(event) => {
            const next = definitions.find((tool) => tool.name === event.target.value);
            setSelectedName(next.name);
            const examples = {
              queryEvidenceTelemetry: '{\n  "reelId": "000000000000000000000000"\n}',
              compareBanTimeline: '{\n  "player": "Himass"\n}',
              draftCommunityAppeal: '{\n  "title": "Community appeal draft",\n  "body": "Unverified text for human review. No claim is asserted as fact.",\n  "evidenceReelIds": []\n}',
            };
            setInput(examples[next.name]);
          }}>
            {definitions.map((definition) => <option key={definition.name} value={definition.name}>{definition.name}</option>)}
          </select>
        </label>
        <label>JSON input
          <textarea rows="4" value={input} onChange={(event) => setInput(event.target.value)} spellCheck="false" />
        </label>
        <button className="primary-button" type="submit" disabled={running}>{running ? 'Running…' : 'Run tool'}</button>
      </form>
      {result && <pre className="tool-result" aria-label="Tool output" aria-live="polite"><code>{JSON.stringify(result, null, 2)}</code></pre>}
      {(webmcp.telemetry.error || webmcp.timeline.error) && <p role="alert" className="tool-error">WebMCP registration failed. Human-readable evidence remains available.</p>}
    </section>
  );
}
