'use client';
import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { Save, Eye, EyeOff } from 'lucide-react';

export default function AdminSettings() {
  const [showKey, setShowKey] = useState(false);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState({
    razorpay_key_id: '',
    razorpay_key_secret: '',
    whatsapp_number: '919618138686',
    email_from: 'bookings@southernsuites.com',
    hero_video: 'hero-video.mp4',
    tagline: 'Where Every Stay Feels Distinctly Southern',
    founded_year: '2021',
    announcement_text: '',
    announcement_active: 'false',
  });

  useEffect(() => {
    async function fetchSettings() {
      try {
        const res = await fetch('/api/admin/settings');
        if (res.ok) {
          const data = await res.json();
          if (Object.keys(data).length > 0) {
            setSettings(prev => ({ ...prev, ...data }));
          }
        }
      } catch (err) {
        console.error('Failed to fetch settings:', err);
      }
    }
    fetchSettings();
  }, []);

  function handleChange(key: string, value: string) {
    setSettings({ ...settings, [key]: value });
  }

  async function saveSettings() {
    setSaving(true);
    const res = await fetch('/api/admin/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(settings),
    });
    if (res.ok) {
      toast.success('Settings saved successfully');
    } else {
      toast.error('Failed to save settings');
    }
    setSaving(false);
  }

  const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <div className="bg-white border border-gold-border mb-5">
      <div className="px-5 py-4 border-b border-gold-border bg-gold-tint">
        <div className="text-xs font-sans text-brand-rich font-medium tracking-wide">{title}</div>
      </div>
      <div className="p-5 space-y-4">{children}</div>
    </div>
  );

  const Field = ({ label, name, type = 'text', placeholder, hint }: { label: string; name: keyof typeof settings; type?: string; placeholder?: string; hint?: string }) => (
    <div>
      <label className="text-[9px] text-gold-dark uppercase tracking-widest font-sans block mb-1.5">{label}</label>
      <div className="relative">
        <input
          type={name === 'razorpay_key_secret' && !showKey ? 'password' : type}
          value={settings[name]}
          onChange={e => handleChange(name, e.target.value)}
          placeholder={placeholder}
          className="input-field text-sm pr-10"
        />
        {name === 'razorpay_key_secret' && (
          <button
            type="button"
            onClick={() => setShowKey(!showKey)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
          >
            {showKey ? <EyeOff size={14} /> : <Eye size={14} />}
          </button>
        )}
      </div>
      {hint && <div className="text-[10px] text-gray-400 font-sans mt-1">{hint}</div>}
    </div>
  );

  return (
    <div className="p-8 max-w-3xl">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="font-serif text-2xl text-brand-rich">Settings</h1>
          <p className="text-xs text-gray-500 font-sans mt-1">Configure payment gateway, notifications, and site content. Changes apply instantly.</p>
        </div>
        <button onClick={saveSettings} disabled={saving} className="btn-gold text-xs py-2.5 px-5 flex items-center gap-2">
          <Save size={13} /> {saving ? 'Saving…' : 'Save All Settings'}
        </button>
      </div>

      <Section title="Razorpay Payment Gateway">
        <div className="bg-amber-50 border border-amber-200 px-4 py-3 text-xs font-sans text-amber-800 mb-2">
          <strong>Test Mode Active</strong> — Add your live Razorpay API keys below to start accepting real payments. Get keys from razorpay.com/dashboard
        </div>
        <Field label="Razorpay Key ID" name="razorpay_key_id" placeholder="rzp_live_xxxxxxxxxxxxxxxxxx" hint="Starts with rzp_test_ (test) or rzp_live_ (production)" />
        <Field label="Razorpay Key Secret" name="razorpay_key_secret" placeholder="Your secret key" hint="Never share this key publicly" />
      </Section>

      <Section title="WhatsApp Notifications">
        <Field label="WhatsApp Business Number" name="whatsapp_number" placeholder="919618138686" hint="Include country code (91 for India). No +, spaces, or dashes." />
      </Section>

      <Section title="Email Notifications">
        <Field label="From Email Address" name="email_from" placeholder="bookings@southernsuites.com" hint="Booking confirmations will be sent from this address via Resend" />
      </Section>

      <Section title="Announcement Banner">
        <Field label="Banner Message" name="announcement_text" placeholder="Special Offer: 20% off on all suites this weekend!" />
        <div className="flex items-center gap-3">
          <label className="text-[9px] text-gold-dark uppercase tracking-widest font-sans font-bold">Enable Banner</label>
          <input 
            type="checkbox" 
            checked={settings.announcement_active === 'true'} 
            onChange={e => handleChange('announcement_active', e.target.checked ? 'true' : 'false')}
            className="w-4 h-4 accent-gold"
          />
        </div>
      </Section>

      <Section title="Website Content">
        <Field label="Hero Video Filename" name="hero_video" placeholder="hero-video.mp4" hint="Upload this file to /public/images/ folder. Supported: .mp4, .webm" />
        <Field label="Homepage Tagline" name="tagline" placeholder="Where Every Stay Feels Distinctly Southern" />
        <Field label="Founded Year" name="founded_year" placeholder="2021" hint="Shown in footer and invoices" />
      </Section>

      <div className="bg-white border border-gold-border p-5">
        <div className="text-xs font-sans text-brand-rich font-medium mb-3">Danger Zone</div>
        <div className="text-xs font-sans text-gray-500 mb-4">These actions cannot be undone. Proceed with caution.</div>
        <button className="border border-red-200 text-red-600 text-[10px] font-sans px-4 py-2 hover:bg-red-50 transition-colors">
          Reset All Settings to Default
        </button>
      </div>
    </div>
  );
}
