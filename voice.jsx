import { useState } from 'react';
import { router, db } from './local';
export function VoiceSettings({ connection }) {
  const [note, say] = useState('');
  return (
    <section className="panel space-y-5 p-6">
      <h2>Voice integration · Simulation</h2>
      <p>Test a fictional provider connection. All settings stay in this browser.</p>
      {Object.entries({ enabled: 'Provider connection', tools: 'Knowledge & booking tools', transfers: 'Staff transfers' }).map(
        ([k, label]) => (
          <label className="menu-row" key={k}>
            <input
              type="checkbox"
              className="!w-auto"
              checked={connection[k]}
              onChange={() => {
                router.change('voice', { [k]: !connection[k] });
                say('Saved locally');
              }}
            />
            {label}
          </label>
        ),
      )}
      <button className="action" onClick={() => say(connection.enabled ? 'Simulated connection healthy' : 'Connection disabled')}>
        Test connection
      </button>
      <p role="status">{note}</p>
    </section>
  );
}
export function LiveVoice({ agent, enabled }) {
  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      <span className="badge">{agent.synced_at ? 'Simulated sync · ' + agent.synced_at : 'Local draft'}</span>
      <button className="soft" disabled={!enabled} onClick={() => router.change('voice/sync/' + agent.id)}>
        Simulate sync
      </button>
    </div>
  );
}
