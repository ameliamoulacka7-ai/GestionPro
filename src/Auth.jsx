
import { useState } from 'react';
import { supabase } from './lib/supabase';

export default function Auth({ onAuthenticated }) {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nom, setNom] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  async function submit(e) {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      if (!supabase) {
        throw new Error('Supabase n’est pas configuré.');
      }

      if (mode === 'register') {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password
        });

        if (error) throw error;

        if (!data.session) {
          setMessage('Compte créé. Vérifie ton e-mail, puis connecte-toi.');
        } else {
          onAuthenticated(data.session);
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password
        });

        if (error) throw error;
        onAuthenticated(data.session);
      }
    } catch (error) {
      setMessage(error.message || 'Une erreur est survenue.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main style={{ maxWidth: 420, margin: '60px auto', padding: 24 }}>
      <h1>GESTIONPRO</h1>
      <p>Gestion commerciale de votre entreprise</p>

      <h2>{mode === 'login' ? 'Connexion' : 'Créer un compte'}</h2>

      <form onSubmit={submit}>
        <label>Adresse e-mail</label>
        <input
          type="email"
          required
          value={email}
          onChange={e => setEmail(e.target.value)}
          style={{ display: 'block', width: '100%', padding: 12, margin: '8px 0 16px' }}
        />

        <label>Mot de passe</label>
        <input
          type="password"
          required
          minLength={6}
          value={password}
          onChange={e => setPassword(e.target.value)}
          style={{ display: 'block', width: '100%', padding: 12, margin: '8px 0 16px' }}
        />

        <button type="submit" disabled={loading} style={{ width: '100%', padding: 12 }}>
          {loading ? 'Patiente...' : mode === 'login' ? 'Se connecter' : 'Créer mon compte'}
        </button>
      </form>

      {message && <p role="alert">{message}</p>}

      <p>
        {mode === 'login' ? 'Pas encore de compte ?' : 'Déjà inscrit ?'}
        {' '}
        <button type="button" onClick={() => {
          setMode(mode === 'login' ? 'register' : 'login');
          setMessage('');
        }}>
          {mode === 'login' ? 'Créer un compte' : 'Se connecter'}
        </button>
      </p>
    </main>
  );
}

export function CompanySetup({ onCreated }) {
  const [nom, setNom] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  async function submit(e) {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      const { data, error } = await supabase.rpc('creer_entreprise', {
        p_nom: nom.trim()
      });

      if (error) throw error;
      onCreated(data);
    } catch (error) {
      setMessage(error.message || 'Impossible de créer l’entreprise.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main style={{ maxWidth: 420, margin: '60px auto', padding: 24 }}>
      <h1>Votre entreprise</h1>
      <p>Renseignez le nom de votre entreprise pour commencer.</p>

      <form onSubmit={submit}>
        <input
          required
          minLength={2}
          value={nom}
          onChange={e => setNom(e.target.value)}
          placeholder="Nom de l’entreprise"
          style={{ display: 'block', width: '100%', padding: 12, marginBottom: 16 }}
        />
        <button type="submit" disabled={loading} style={{ width: '100%', padding: 12 }}>
          {loading ? 'Création...' : 'Créer mon entreprise'}
        </button>
      </form>

      {message && <p role="alert">{message}</p>}
    </main>
  );
}
