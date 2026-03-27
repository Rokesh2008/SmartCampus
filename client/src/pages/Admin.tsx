import React, { useState } from 'react';
import { useUser } from '@/hooks/use-auth';
import { useLocations, usePaths, useCreateLocation, useDeleteLocation, useCreatePath, useDeletePath } from '@/hooks/use-campus';
import { GlassCard, CyberButton, CyberInput } from '@/components/FuturisticUI';
import { MapPin, Route, ShieldAlert, Trash2, Home } from 'lucide-react';
import { Link, useLocation } from 'wouter';

export default function Admin() {
  const { data: user, isLoading: authLoading } = useUser();
  const [, navigate] = useLocation();

  React.useEffect(() => {
    if (!authLoading && (!user || user.role !== 'Admin')) {
      navigate('/');
    }
  }, [user, authLoading, navigate]);

  const { data: locations } = useLocations();
  const { data: paths } = usePaths();

  const { mutate: createLoc, isPending: locCreating } = useCreateLocation();
  const { mutate: deleteLoc } = useDeleteLocation();
  const { mutate: createPath, isPending: pathCreating } = useCreatePath();
  const { mutate: deletePath } = useDeletePath();

  const [activeTab, setActiveTab] = useState<'locations' | 'paths'>('locations');

  const [locName, setLocName] = useState('');
  const [locLat, setLocLat] = useState('');
  const [locLng, setLocLng] = useState('');
  const [locCat, setLocCat] = useState('Building');
  const [locDesc, setLocDesc] = useState('');

  const [pathSrc, setPathSrc] = useState('');
  const [pathTgt, setPathTgt] = useState('');
  const [pathDist, setPathDist] = useState('');

  const handleCreateLocation = (e: React.FormEvent) => {
    e.preventDefault();
    createLoc(
      {
        name: locName,
        latitude: parseFloat(locLat),
        longitude: parseFloat(locLng),
        category: locCat,
        description: locDesc,
      },
      {
        onSuccess: () => {
          setLocName('');
          setLocLat('');
          setLocLng('');
          setLocDesc('');
        },
      },
    );
  };

  const handleCreatePath = (e: React.FormEvent) => {
    e.preventDefault();
    createPath(
      {
        sourceId: parseInt(pathSrc),
        targetId: parseInt(pathTgt),
        distance: parseFloat(pathDist),
      },
      {
        onSuccess: () => {
          setPathSrc('');
          setPathTgt('');
          setPathDist('');
        },
      },
    );
  };

  if (authLoading || !user || user.role !== 'Admin') return null;

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="flex flex-col gap-4 border-b border-primary/20 pb-6 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="flex items-center gap-3 text-3xl text-secondary">
              <ShieldAlert className="h-8 w-8" />
              Command Override
            </h1>
            <p className="mt-2 text-sm font-display uppercase tracking-widest text-muted-foreground">
              System Database Configuration
            </p>
          </div>
          <Link href="/">
            <CyberButton variant="ghost" className="border border-primary/50 text-primary">
              <Home className="mr-2 inline h-4 w-4" />
              Return to Map
            </CyberButton>
          </Link>
        </div>

        <div className="flex gap-4">
          <CyberButton
            variant={activeTab === 'locations' ? 'primary' : 'ghost'}
            onClick={() => setActiveTab('locations')}
            className={activeTab !== 'locations' ? 'border border-primary/20' : ''}
          >
            <MapPin className="mr-2 inline h-4 w-4" /> Nodes
          </CyberButton>
          <CyberButton
            variant={activeTab === 'paths' ? 'secondary' : 'ghost'}
            onClick={() => setActiveTab('paths')}
            className={activeTab !== 'paths' ? 'border border-secondary/20' : ''}
          >
            <Route className="mr-2 inline h-4 w-4" /> Vectors
          </CyberButton>
        </div>

        {activeTab === 'locations' && (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
            <GlassCard className="lg:col-span-1 border-primary/30">
              <h2 className="mb-6 text-xl">Initialize Node</h2>
              <form onSubmit={handleCreateLocation} className="space-y-4">
                <CyberInput label="Node Name" value={locName} onChange={(e) => setLocName(e.target.value)} required />
                <div className="grid grid-cols-2 gap-4">
                  <CyberInput label="Latitude" type="number" step="any" value={locLat} onChange={(e) => setLocLat(e.target.value)} required />
                  <CyberInput label="Longitude" type="number" step="any" value={locLng} onChange={(e) => setLocLng(e.target.value)} required />
                </div>
                <div className="flex flex-col gap-2">
                  <label className="text-xs font-display uppercase text-primary/80">Category</label>
                  <select
                    className="w-full rounded-lg border border-primary/30 bg-black/40 px-4 py-3 text-foreground focus:border-primary focus:outline-none"
                    value={locCat}
                    onChange={(e) => setLocCat(e.target.value)}
                  >
                    <option>Building</option>
                    <option>Gate</option>
                    <option>Facility</option>
                    <option>Park</option>
                  </select>
                </div>
                <CyberInput label="Description" value={locDesc} onChange={(e) => setLocDesc(e.target.value)} required />
                <CyberButton type="submit" className="mt-4 w-full" disabled={locCreating}>
                  {locCreating ? 'Deploying...' : 'Deploy Node'}
                </CyberButton>
              </form>
            </GlassCard>

            <GlassCard className="h-[600px] overflow-y-auto border-primary/30 lg:col-span-2">
              <h2 className="mb-6 text-xl">Active Nodes Registry</h2>
              <div className="space-y-3">
                {locations?.map((loc) => (
                  <div key={loc.id} className="flex items-center justify-between rounded-lg border border-primary/20 bg-black/40 p-4 transition-colors hover:border-primary/50">
                    <div>
                      <h3 className="text-lg font-bold">{loc.name}</h3>
                      <p className="font-mono text-xs text-muted-foreground">
                        [{loc.latitude.toFixed(5)}, {loc.longitude.toFixed(5)}] | {loc.category}
                      </p>
                    </div>
                    <button
                      onClick={() => deleteLoc(loc.id)}
                      className="rounded-md p-2 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="h-5 w-5" />
                    </button>
                  </div>
                ))}
                {locations?.length === 0 && <p className="italic text-muted-foreground">No nodes detected in sector.</p>}
              </div>
            </GlassCard>
          </div>
        )}

        {activeTab === 'paths' && (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
            <GlassCard className="lg:col-span-1 border-secondary/30">
              <h2 className="mb-6 text-xl text-secondary">Initialize Vector</h2>
              <form onSubmit={handleCreatePath} className="space-y-4">
                <div className="flex flex-col gap-2">
                  <label className="text-xs font-display uppercase text-secondary/80">Source Node</label>
                  <select
                    className="w-full rounded-lg border border-secondary/30 bg-black/40 px-4 py-3 text-foreground focus:border-secondary focus:outline-none"
                    value={pathSrc}
                    onChange={(e) => setPathSrc(e.target.value)}
                    required
                  >
                    <option value="" disabled>
                      Select origin...
                    </option>
                    {locations?.map((loc) => (
                      <option key={`s-${loc.id}`} value={loc.id}>
                        {loc.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col gap-2">
                  <label className="text-xs font-display uppercase text-secondary/80">Target Node</label>
                  <select
                    className="w-full rounded-lg border border-secondary/30 bg-black/40 px-4 py-3 text-foreground focus:border-secondary focus:outline-none"
                    value={pathTgt}
                    onChange={(e) => setPathTgt(e.target.value)}
                    required
                  >
                    <option value="" disabled>
                      Select destination...
                    </option>
                    {locations?.map((loc) => (
                      <option key={`t-${loc.id}`} value={loc.id}>
                        {loc.name}
                      </option>
                    ))}
                  </select>
                </div>
                <CyberInput
                  label="Distance (meters)"
                  type="number"
                  step="any"
                  value={pathDist}
                  onChange={(e) => setPathDist(e.target.value)}
                  className="focus:border-secondary"
                  required
                />
                <CyberButton type="submit" variant="secondary" className="mt-4 w-full" disabled={pathCreating}>
                  {pathCreating ? 'Establishing...' : 'Establish Vector'}
                </CyberButton>
              </form>
            </GlassCard>

            <GlassCard className="h-[600px] overflow-y-auto border-secondary/30 lg:col-span-2">
              <h2 className="mb-6 text-xl text-secondary">Active Vector Registry</h2>
              <div className="space-y-3">
                {paths?.map((path) => {
                  const src = locations?.find((l) => l.id === path.sourceId)?.name || 'Unknown';
                  const tgt = locations?.find((l) => l.id === path.targetId)?.name || 'Unknown';
                  return (
                    <div key={path.id} className="flex items-center justify-between rounded-lg border border-secondary/20 bg-black/40 p-4 transition-colors hover:border-secondary/50">
                      <div className="flex items-center gap-4">
                        <Route className="h-5 w-5 text-secondary/50" />
                        <div>
                          <h3 className="font-bold text-foreground">
                            {src} <span className="mx-2 text-secondary">-&gt;</span> {tgt}
                          </h3>
                          <p className="mt-1 font-mono text-xs text-secondary/70">Distance: {path.distance.toFixed(2)}m</p>
                        </div>
                      </div>
                      <button
                        onClick={() => deletePath(path.id)}
                        className="rounded-md p-2 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 className="h-5 w-5" />
                      </button>
                    </div>
                  );
                })}
                {paths?.length === 0 && <p className="italic text-muted-foreground">No vectors established.</p>}
              </div>
            </GlassCard>
          </div>
        )}
      </div>
    </div>
  );
}
