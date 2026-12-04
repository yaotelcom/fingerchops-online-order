import React from 'react';
import { ServerCrash, Terminal, ExternalLink } from 'lucide-react';

export default function BackendConfigGuard() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
      <div className="w-full max-w-xl rounded-2xl border border-amber-200 bg-white p-7 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-800">
            <ServerCrash className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900">Backend Configuration Required</h1>
            <p className="text-xs text-slate-500">Finger Chops Ventures — Production Deployment</p>
          </div>
        </div>

        <p className="mt-4 text-sm text-slate-600">
          This production app connects directly to your Google Sheets Apps Script backend. Set the environment variable below before going live:
        </p>

        <div className="mt-4 rounded-xl bg-slate-900 p-4 font-mono text-xs text-slate-200">
          <p className="flex items-center gap-1.5 text-amber-400">
            <Terminal className="h-3.5 w-3.5" /> .env.local / Vercel Environment Variables
          </p>
          <p className="mt-2">VITE_APPS_SCRIPT_URL=https://script.google.com/macros/s/YOUR_ID/exec</p>
          <p className="text-slate-400">VITE_API_SECRET=your_optional_shared_secret</p>
        </div>

        <ol className="mt-5 list-decimal space-y-2 pl-5 text-xs text-slate-600">
          <li>Open your Google Sheet → <strong>Extensions → Apps Script</strong> and paste <code className="rounded bg-slate-100 px-1 py-0.5 font-mono">google-apps-script/Code.gs</code>.</li>
          <li>Add <code className="rounded bg-slate-100 px-1 py-0.5 font-mono">INITIAL_ADMIN_USER</code> and <code className="rounded bg-slate-100 px-1 py-0.5 font-mono">INITIAL_ADMIN_PIN</code> in Script Properties, then run <code className="rounded bg-slate-100 px-1 py-0.5 font-mono">setupProductionSheets()</code> once.</li>
          <li>Deploy as a <strong>Web app</strong> (Execute as: <em>Me</em>, Who has access: <em>Anyone</em>) and copy the <code className="rounded bg-slate-100 px-1 py-0.5 font-mono">/exec</code> URL.</li>
          <li>Add <code className="rounded bg-slate-100 px-1 py-0.5 font-mono">VITE_APPS_SCRIPT_URL</code> in <strong>Vercel → Project Settings → Environment Variables</strong> and redeploy.</li>
        </ol>

        <div className="mt-5 border-t border-slate-100 pt-4 text-xs text-slate-500">
          See <code className="font-mono font-semibold text-slate-700">README.md</code> in the repository for complete step-by-step GitHub &amp; Vercel instructions.
        </div>
      </div>
    </div>
  );
}
