import { expect, test } from 'vitest';
import { aNotice, APPAREILS, nomComplet, proposerAppareils, reconnaitre } from '../src/content/appareils';
import { inventaire } from '../src/lib/inventaire';
import { preuveDe } from '../src/lib/notices';
const qui = (n: string, t = 'x-walkie') => reconnaitre(n, t)?.id;
test('le walkie de Simon, écrit de toutes les façons', () => {
  for (const n of ['Gaswei G2 Pro+', 'G2PRO+', 'gaswei g2pro+ noir', 'G2 PRO +', 'Gaswei G2 Pro Plus']) expect([n, qui(n)]).toEqual([n, 'gaswei-g2proplus']);
  expect(proposerAppareils('gaswei g2', 'x-walkie').map(nomComplet)).toEqual(['Gaswei G2 Pro+']); expect(proposerAppareils('gas', 'x-walkie')).toHaveLength(3); expect(proposerAppareils('g2', 'x-walkie').map((a) => a.id)).toEqual(['gaswei-g2proplus']);
});
test('jamais le guide d’un modèle voisin', () => {
  expect([qui('Gaswei G2 Pro'), qui('Gaswei G1 Pro'), qui('Gaswei G1 Pro+'), qui('Midland ER310PRO', 'radio'), qui('Midland ER310', 'radio'), qui('Retevis T10'), qui('Uniden T100'), qui('Midland T71VP3'), qui('Motorola T800'), qui('ST800')]).toEqual([undefined, 'gaswei-g1pro', 'gaswei-g1proplus', undefined, 'midland-er310', undefined, undefined, 'midland-t71', 'motorola-t800', undefined]);
});
test('CB, génératrice, MeshCore, et « Autre chose »', () => {
  expect([qui('Uniden Bearcat 880', 'x-cb'), qui('Bearcat 980 SSB', 'x-cb'), qui('Uniden PRO520XL', 'x-cb'), qui('Cobra 29 LTD Classic', 'autre-signaux'), qui('Honda EU2200i', 'generatrice'), qui('ThinkNode M1', 'x-meshcore'), qui('Elecrow Thinknode-M1', 'x-walkie'), qui('ThinkNode M3', 'x-meshcore')]).toEqual(['uniden-bearcat-880', 'uniden-bearcat-980ssb', 'uniden-pro520xl', 'cobra-29ltd', 'honda-eu2200i', 'thinknode-m1', 'thinknode-m1', undefined]);
});
test('pas de guide offert pour une lampe ou un pansement', () => { expect(['lampe', 'mat-pansement', 'eau', 'autre-plaies', 'co'].some(aNotice)).toBe(false); expect(['x-cb', 'generatrice', 'batterie', 'autre-signaux'].every(aNotice)).toBe(true); });
test('la liste : HTTPS, sans doublon, des sortes qui existent', () => {
  expect(new Set(APPAREILS.map((a) => a.id)).size).toBe(APPAREILS.length); expect(APPAREILS.flatMap((a) => a.notices).every((n) => n.url.startsWith('https://'))).toBe(true); expect(APPAREILS.every((a) => inventaire.essentiel(a.type))).toBe(true);
  for (const a of APPAREILS) if (a.id !== 'meshcore') expect([a.id, reconnaitre(`${a.marque} ${a.nom.split(',')[0]}`, a.type)?.id]).toEqual([a.id, a.id]);
});
test('modèle inconnu : ce qu’on cherche dans le document', () => { expect(preuveDe('Retevis RT-22')?.test('RETEVIS RT22 manual')).toBe(true); expect(preuveDe('Retevis RT22')?.test('RT21')).toBe(false); expect(preuveDe('Violon')).toBeUndefined(); });
