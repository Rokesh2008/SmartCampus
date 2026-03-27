import React, { useState } from 'react';
import { useLogin } from '@/hooks/use-auth';
import { GlassCard, CyberInput, CyberButton } from '@/components/FuturisticUI';
import { Terminal, Lock, User, AlertCircle } from 'lucide-react';
import { useLocation, Link } from 'wouter';

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { mutate: login, isPending } = useLogin();
  const [, navigate] = useLocation();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    login({ username, password }, {
      onSuccess: () => navigate('/'),
      onError: (err) => setError(err.message)
    });
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background elements */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/20 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-secondary/20 rounded-full blur-[100px] pointer-events-none" />
      
      <GlassCard className="w-full max-w-md z-10">
        <div className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 rounded-full bg-primary/10 border border-primary flex items-center justify-center mb-4 neon-glow">
            <Terminal className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-3xl text-center">System Access</h1>
          <p className="text-muted-foreground text-sm font-display tracking-widest mt-2 uppercase">Authenticate to continue</p>
        </div>

        {error && (
          <div className="mb-6 p-3 bg-destructive/10 border border-destructive rounded-lg flex items-center gap-2 text-destructive text-sm font-display">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <CyberInput 
            label="Username"
            placeholder="Enter operator ID"
            icon={<User className="w-5 h-5" />}
            value={username}
            onChange={e => setUsername(e.target.value)}
            required
          />
          
          <CyberInput 
            label="Security Key"
            type="password"
            placeholder="Enter passphrase"
            icon={<Lock className="w-5 h-5" />}
            value={password}
            onChange={e => setPassword(e.target.value)}
            required
          />

          <CyberButton 
            type="submit" 
            className="w-full mt-4"
            disabled={isPending}
          >
            {isPending ? 'Verifying...' : 'Initialize Connection'}
          </CyberButton>
        </form>

        <div className="mt-6 text-center text-sm text-muted-foreground">
          New operator? <Link href="/register" className="text-primary hover:text-primary/80 transition-colors uppercase font-display tracking-widest">Register</Link>
        </div>
      </GlassCard>
    </div>
  );
}
