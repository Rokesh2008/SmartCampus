import React from 'react';
import { GlassCard, CyberButton } from './FuturisticUI';
import { Location } from '@shared/schema';
import { MapPin, Navigation, Crosshair, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface NavigationOverlayProps {
  locations: Location[];
  startId?: number;
  endId?: number;
  distance?: number;
  onSetStart: (id: number) => void;
  onSetEnd: (id: number) => void;
  onClear: () => void;
}

export function NavigationOverlay({ locations, startId, endId, distance, onSetStart, onSetEnd, onClear }: NavigationOverlayProps) {
  return (
    <div className="absolute top-4 left-4 z-[1000] w-80 md:w-96 flex flex-col gap-4">
      <GlassCard className="!p-4">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg flex items-center gap-2">
            <Navigation className="w-5 h-5 text-primary" />
            Nav-System
          </h2>
          {(startId || endId) && (
            <button onClick={onClear} className="text-muted-foreground hover:text-destructive transition-colors">
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        <div className="space-y-4">
          <div className="flex flex-col gap-1">
            <label className="text-xs font-display text-secondary uppercase">Origin</label>
            <div className="relative">
              <Crosshair className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-secondary/70" />
              <select 
                className="w-full bg-black/50 border border-secondary/30 rounded-lg py-2 pl-9 pr-4 text-sm focus:outline-none focus:border-secondary appearance-none text-foreground"
                value={startId || ''}
                onChange={(e) => onSetStart(Number(e.target.value))}
              >
                <option value="" disabled className="bg-background">Select starting point...</option>
                {locations.map(loc => (
                  <option key={`start-${loc.id}`} value={loc.id} className="bg-background">{loc.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-xs font-display text-accent uppercase">Destination</label>
            <div className="relative">
              <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-accent/70" />
              <select 
                className="w-full bg-black/50 border border-accent/30 rounded-lg py-2 pl-9 pr-4 text-sm focus:outline-none focus:border-accent appearance-none text-foreground"
                value={endId || ''}
                onChange={(e) => onSetEnd(Number(e.target.value))}
              >
                <option value="" disabled className="bg-background">Select destination...</option>
                {locations.map(loc => (
                  <option key={`end-${loc.id}`} value={loc.id} className="bg-background">{loc.name}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </GlassCard>

      <AnimatePresence>
        {distance !== undefined && (
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -50 }}
          >
            <GlassCard className="!p-4 border-l-4 border-l-primary flex items-center justify-between">
              <div>
                <p className="text-xs font-display text-muted-foreground uppercase tracking-widest">Est. Distance</p>
                <p className="text-2xl font-bold neon-text">{distance.toFixed(2)} m</p>
              </div>
              <div className="w-12 h-12 rounded-full border border-primary/30 flex items-center justify-center bg-primary/10">
                <Navigation className="w-6 h-6 text-primary" />
              </div>
            </GlassCard>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
