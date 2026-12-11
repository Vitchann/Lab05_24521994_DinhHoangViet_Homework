import { useEffect, useMemo, useRef, useState } from 'react';
import { useEvidenceWebMCP } from '../tools/useEvidenceWebMCP.jsx';
import { createReadToolDefinitions } from '../tools/definitions.js';

export default function AgentToolsPanel() {
  const webmcp = useEvidenceWebMCP();
  const definitions = useMemo(() => createReadToolDefinitions(), []);
  const [selectedName, setSelectedName] = useState(definitions[0].name);
  const [input, setInput] = useState('{\n  "reelId": "000000000000000000000000"\n}');
  const [result, setResult] = useState(null);
  const [running, setRunning] = useState(false);
  const requestController = useRef(null);
  const status = [webmcp.telemetry, webmcp.timeline];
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
            setInput(next.name === 'queryEvidenceTelemetry'
              ? '{\n  "reelId": "000000000000000000000000"\n}'
              : '{\n  "player": "Himass"\n}');
          }}>
            {definitions.map((definition) => <option key={definition.name} value={definition.name}>{definition.name}</option>)}
          </select>
        </label>
        <label>JSON input
          <textarea rows="4" value={input} onChange={(event) => setInput(event.target.value)} spellCheck="false" />
        </label>
        <button className="primary-button" type="submit" disabled={running}>{running ? 'Running…' : 'Run tool'}</button>
      </form>
      {result && <pre className="tool-result" aria-label="Tool output"><code>{JSON.stringify(result, null, 2)}</code></pre>}
      {(webmcp.telemetry.error || webmcp.timeline.error) && <p role="alert" className="tool-error">WebMCP registration failed. Human-readable evidence remains available.</p>}
    </section>
  );
}
