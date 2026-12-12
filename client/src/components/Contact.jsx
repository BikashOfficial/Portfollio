import { useState } from 'react';
import { ArrowUpRight, Github, Linkedin, Mail, MessageCircle, Phone } from 'lucide-react';
import { SiWhatsapp } from 'react-icons/si';
import { usePortfolio } from '../data/portfolio';
import { submitContactForm } from '../services/commonService';

export default function Contact({ contactRef }) {
  const { profile } = usePortfolio();
  const phone = profile.phone.replace(/[^\d+]/g, '');
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState('');
  async function send(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setSending(true);
    setStatus('');
    try {
      const result = await submitContactForm(Object.fromEntries(new FormData(form)));
      setStatus(result.message);
      if (result.success) form.reset();
    } catch {
      setStatus('Couldn’t send your message. Please email me directly.');
    } finally {
      setSending(false);
    }
  }
  return <section id="contact" ref={contactRef}>
    <div className="wrap block split">
      <div>
        <h2>Let’s talk<span>.</span></h2>
        <div className="contact-options">
          <a href={'mailto:' + profile.email}><Mail /><span>Email me<small>{profile.email}</small></span></a>
          <a href={'tel:' + phone}><Phone /><span>Call me<small>{profile.phone}</small></span></a>
          <a href={'https://wa.me/' + phone.replace(/\D/g, '')} target="_blank" rel="noreferrer"><SiWhatsapp />WhatsApp</a>
          <a href={'sms:' + phone}><MessageCircle />Text me</a>
          <a href={profile.linkedin} target="_blank" rel="noreferrer"><Linkedin />LinkedIn</a>
          <a href={profile.github} target="_blank" rel="noreferrer"><Github />GitHub</a>
        </div>
      </div>
      <form onSubmit={send}>
        <label>Name<input name="name" required maxLength={120} autoComplete="name" placeholder="Your name" /></label>
        <label>Email<input name="email" type="email" required maxLength={254} autoComplete="email" placeholder="you@example.com" /></label>
        <label>Message<textarea name="message" rows={4} required maxLength={5000} placeholder="What are you working on?" /></label>
        <button className="pill ink" disabled={sending}>{sending ? 'Sending…' : 'Send message'}<ArrowUpRight /></button>
        <p role="status">{status}</p>
      </form>
    </div>
  </section>;
}
