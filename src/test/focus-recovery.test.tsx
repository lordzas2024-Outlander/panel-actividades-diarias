import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FocusTimer } from '@/components/FocusTimer';
import { initialProgress, type FocusSession } from '@/lib/study';

afterEach(()=>{cleanup();vi.restoreAllMocks();});
describe('Focus save recovery',()=>{
 it('retries a failed completion with the original end time and prevents starting another session',async()=>{
  const focus:FocusSession={id:'recovery',actividad:'Listening',rutina:'manana',fecha:'2026-12-16',durationMs:1500000,elapsedMs:30000,startedAt:null};
  const finish=vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(undefined);
  const retry=vi.fn();
  const change=vi.fn();
  const props={rutina:'manana' as const,disabled:false,saving:false,onFinish:finish,onChange:change,onRetry:retry};
  const view=render(<FocusTimer {...props} progress={{...initialProgress,activeFocus:focus}}/>);
  fireEvent.click(screen.getByRole('button',{name:'Finalizar y guardar',exact:true}));
  await screen.findByText(/Guardado pendiente: 0.5 min de Listening/);
  const originalTime=finish.mock.calls[0]?.[1];
  view.rerender(<FocusTimer {...props} progress={{...initialProgress,activeFocus:null}}/>);
  expect(screen.getByRole('button',{name:'Iniciar sesión de foco',exact:true})).toBeDisabled();
  fireEvent.click(screen.getByRole('button',{name:'Reintentar guardado',exact:true}));
  await screen.findByText('Tu tiempo se ha guardado en Lovable Cloud.');
  expect(finish).toHaveBeenLastCalledWith(focus,originalTime);
  expect(retry).not.toHaveBeenCalled();
  expect(screen.getByRole('button',{name:'Iniciar sesión de foco',exact:true})).toBeEnabled();
 });
 it('retries the full latest progress after a failed timer transition',async()=>{
  const change=vi.fn().mockRejectedValue(new Error('offline'));
  const retry=vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(undefined);
  render(<FocusTimer progress={initialProgress} rutina="manana" disabled={false} saving={false} onChange={change} onFinish={vi.fn()} onRetry={retry}/>);
  fireEvent.change(screen.getByLabelText('Actividad de foco'),{target:{value:'Writing'}});
  fireEvent.click(screen.getByRole('button',{name:'Iniciar sesión de foco',exact:true}));
  await screen.findByText(/No se pudo guardar el contador/);
  fireEvent.click(screen.getByRole('button',{name:'Reintentar guardado',exact:true}));
  await screen.findByText(/El guardado sigue pendiente/);
  fireEvent.click(screen.getByRole('button',{name:'Reintentar guardado',exact:true}));
  await screen.findByText('Tu tiempo se ha guardado en Lovable Cloud.');
  await waitFor(()=>expect(retry).toHaveBeenCalledTimes(2));
  expect(change).toHaveBeenCalledTimes(1);
 });
});