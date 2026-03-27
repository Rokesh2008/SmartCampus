import React, { useState } from 'react';
import { useRegister } from '@/hooks/use-auth';
import { GlassCard, CyberInput, CyberButton } from '@/components/FuturisticUI';
import { Terminal, Lock, User, AlertCircle } from 'lucide-react';
import { useLocation, Link } from 'wouter';

export default function Register() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { mutate: register, isPending } = useRegister();
  const [, navigate] = useLocation();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    register({ username, password }, {
      onSuccess: () => navigate('/'),
      onError: (err) => setError(err.message)
    });
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute top-1/4 right-1/4 w-96 h-96 bg-primary/20 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-1/4 left-1/4 w-96 h-96 bg-secondary/20 rounded-full blur-[100px] pointer-events-none" />
      
      <GlassCard className="w-full max-w-md z-10 border-secondary/50">
        <div className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 rounded-full bg-secondary/10 border border-secondary flex items-center justify-center mb-4 neon-glow-secondary">
            <Terminal className="w-8 h-8 text-secondary" />
          </div>
          <h1 className="text-3xl text-center text-transparent bg-clip-text bg-gradient-to-r from-secondary to-primary">New Operator</h1>
          <p className="text-muted-foreground text-sm font-display tracking-widest mt-2 uppercase">Create credentials</p>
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
            placeholder="Choose operator ID"
            icon={<User className="w-5 h-5 text-secondary/60" />}
            value={username}
            onChange={e => setUsername(e.target.value)}
            className="focus:border-secondary focus:shadow-[0_0_15px_rgba(176,38,255,0.2)]"
            required
          />
          
          <CyberInput 
            label="Security Key"
            type="password"
            placeholder="Create passphrase"
            icon={<Lock className="w-5 h-5 text-secondary/60" />}
            value={password}
            onChange={e => setPassword(e.target.value)}
            className="focus:border-secondary focus:shadow-[0_0_15px_rgba(176,38,255,0.2)]"
            required
          />

          <CyberButton 
            type="submit" 
            variant="secondary"
            className="w-full mt-4"
            disabled={isPending}
          >
            {isPending ? 'Registering...' : 'Establish Identity'}
          </CyberButton>
        </form>

        <div className="mt-6 text-center text-sm text-muted-foreground">
          Existing operator? <Link href="/login" className="text-secondary hover:text-secondary/80 transition-colors uppercase font-display tracking-widest">Login</Link>
        </div>
      </GlassCard>
    </div>
  );
}
