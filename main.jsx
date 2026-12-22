import { createRoot } from 'react-dom/client';
import Desk from './dashboard';
import Welcome from './welcome';
import { props, commit, db, reset, useAppearance } from './local';
import { access } from './sample';
import './relay.css';
import './style.css';
function Profile() {
  return (
    <section className="panel mx-auto mt-8 max-w-md space-y-4 p-6">
      <h1>Account settings</h1>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          commit({ ...db, profile: e.target.elements.display.value });
          location.hash = 'desk';
        }}
      >
        <label>
          Fictional display name
          <input name="display" required defaultValue={db.profile} />
        </label>
        <button className="action">Save profile</button>
      </form>
      <button className="soft" onClick={() => useAppearance().updateAppearance(db.theme === 'dark' ? 'light' : 'dark')}>
        Switch theme
      </button>
      <p>
        Role access is simulated. Sign-in, password changes and two-factor verification are disabled. Reset demo clears this local
        workspace.
      </p>
      <a className="soft" href="#desk">
        Return to desk
      </a>
    </section>
  );
}
function App() {
  const tour = ['#tour', '#features', '#pricing'].includes(location.hash);
  return (
    <div className="relay min-h-screen bg-background text-foreground">
      <div className="strip print:hidden">
        <strong>
          Relay <span>· Simulation</span>
        </strong>
        <small>Fictional data only · Saved locally · No real calls or payments</small>
        <a href={tour ? '#desk' : '#tour'}>{tour ? 'Workspace' : 'Product tour'}</a>
        <select
          aria-label="Demo access"
          value={db.member ? 'member-' + db.member : db.role}
          onChange={(e) => {
            const member = db.records.team.find((x) => 'member-' + x.id === e.target.value);
            commit({ ...db, role: member?.role || e.target.value, member: member?.id });
            location.hash = 'desk';
          }}
        >
          {Object.keys(access).map((r) => (
            <option key={r}>{r}</option>
          ))}
          <optgroup label="Preview member">
            {db.records.team
              .filter((m) => m.role !== 'Owner')
              .map((m) => (
                <option key={m.id} value={'member-' + m.id}>
                  {m.name} · {m.role}
                </option>
              ))}
          </optgroup>
        </select>
        <button
          onClick={() => {
            if (confirm('Reset this browser’s simulated workspace?')) {
              reset();
              location.hash = 'desk';
              location.reload();
            }
          }}
        >
          Reset demo
        </button>
      </div>
      {document.body.dataset.temporary && <p>Storage unavailable. This session is temporary.</p>}
      {tour ? (
        <Welcome plans={db.plans} />
      ) : location.hash === '#profile' ? (
        <Profile />
      ) : db.role !== 'Super admin' && db.businesses[0].suspended ? (
        <p className="p-8">Workspace suspended. Switch to Super admin and restore access under Businesses.</p>
      ) : (
        <Desk key={db.member || db.role} {...props()} />
      )}
    </div>
  );
}
document.documentElement.classList.toggle('dark', db.theme === 'dark');
const root = createRoot(document.querySelector('#root'));
function render() {
  root.render(<App />);
}
window.addEventListener('relay', render);
window.addEventListener('hashchange', () => {
  window.speechSynthesis?.cancel();
  render();
  if (!['#pricing', '#features'].includes(location.hash)) window.scrollTo(0, 0);
});
render();
