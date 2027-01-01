// src/stores/projectStore.ts
import { defineStore } from 'pinia';
import { saveProject, loadProject, listProjects, newProjectId as genId } from '../lib/storage/projects';
import { isName, isSaved } from '../lib/storage/saveList';
import type { Work } from '../lib/storage/draft';

// Strip Vue proxies / methods / DOM nodes so IDB structured clone never fails
const toSerializable = <T>(v: T): T =>
    JSON.parse(JSON.stringify(v)) as T;

type ProjectSnapshot = {
    projectId: string;
    meta?: {
        name: string;
        createdAt?: string;
        updatedAt?: string;
    };
    data: any;
    name?: string; // legacy top-level name
};

// useProjectSync copies settings changes into `data` once they settle; this hook copies a
// pending change at once. Kept outside the state: it's a function, not project data.
let flushHook: (() => void) | null = null;
// ProjectControls' unsaved-changes check (its status dot), for whatever would replace the open
// project without going through it (a share link pasted into the address bar)
let unsavedCheck: (() => boolean) | null = null;
// useProjectSync's factory reset: puts the settings back to the factory's (and closes what's
// open) and returns them as a snapshot, for a new project that starts empty (newProject's reset)
let resetHook: (() => any) | null = null;

export const useProjectStore = defineStore('project', {
    state: () => ({
        projectId: '' as string,
        name: 'Untitled' as string,
        data: {} as any,
        loaded: false as boolean,
        // The id saveAs() last gave the open work: the same work under a new name, so whatever
        // watches projectId for a new project (the undo history, a key waiting for the bar)
        // carries on while projectId === continuedId (isContinued). Not project data.
        continuedId: '' as string,
        // The open project came from a share link (openShared()) and hasn't been saved in this
        // browser: it has no record in IndexedDB until Save. Cleared by save, Save a copy…, opening
        // and creating a project.
        fromLink: false as boolean,
        // The open project is a save someone made, so it's in the Open lists (isSaved() in
        // saveList.ts). While it isn't, Save asks for a name (item 84).
        hasSave: false as boolean,
        // It has a record in IndexedDB, so the next start can open it again (item 84). A new
        // project's is written as it opens; a share link's has none until Save.
        stored: false as boolean,
        // Work an earlier page left unsaved, opened from its safety copy (item 84: openDraft()), and
        // the name of the save it belongs to, if any. null for every other project.
        leftOpen: null as { savedName: string } | null,
        // ProjectControls' status dot, for the ☰ keys (item 84)
        unsaved: false as boolean,
    }),
    getters: {
        // The open project is the work that was open before, saved under a new name (Save a copy…)
        isContinued: (state) => !!state.projectId && state.projectId === state.continuedId,
    },
    actions: {
        // A new project, saved at once so it has a record. With `reset` (File → New, deleting the
        // open project) the settings go back to the factory's first and it starts from them; the
        // reset is done here, for this project only. Until item 74 a stored flag asked for it, and
        // when it was set after the new project was made (deleting the open project) it waited and
        // wiped the next project opened, saving it empty (the maintainer's note 26).
        // It opens even where its record can't be written (a browser that's full, or won't let the
        // app at its storage): Save says so then (item 84; until then the app was left half open,
        // its Save grey).
        async newProject(name = 'Untitled', initialData: any = {}, opts: { reset?: boolean } = {}): Promise<void> {
            if (opts.reset && resetHook) initialData = resetHook();
            this.continuedId = '';
            this.fromLink = false;
            this.leftOpen = null;
            this.hasSave = isName(name); // an import: a save at once
            this.stored = false;
            this.projectId = genId();
            this.name = name;
            // store a plain, cloneable snapshot
            this.data = toSerializable(initialData);
            this.loaded = true;

            const now = new Date().toISOString();
            const record: ProjectSnapshot = {
                projectId: this.projectId,
                meta: {
                    name: this.name,
                    createdAt: now,
                    updatedAt: now,
                },
                data: toSerializable(this.data),
            };

            let stored = true;
            try {
                await saveProject(record, true);
            } catch (err) {
                console.error('New project not stored:', err);
                stored = false;
            }
            if (this.projectId !== record.projectId) return; // (another opened meanwhile)
            this.stored = stored;
            if (!stored) this.hasSave = false;
        },

        async load(projectId: string): Promise<boolean> {
            const snap = (await loadProject(projectId)) as ProjectSnapshot | null;
            if (!snap) return false;

            this.continuedId = ''; // opened, even if it's the one Save a copy… just wrote
            this.fromLink = false;
            this.leftOpen = null;
            this.hasSave = isSaved(snap);
            this.stored = true;
            this.projectId = snap.projectId;
            // Support both meta.name and legacy top-level name
            this.name = snap.meta?.name ?? snap.name ?? 'Untitled';
            // Make sure incoming data is plain
            this.data = toSerializable(snap.data);
            this.loaded = true;

            return true;
        },

        // A project from a share link (src/lib/storage/share.ts), opened as an unsaved copy: a
        // new id, nothing written to IndexedDB (so it can't replace a saved project, and isn't in
        // File → Open) until it's saved.
        openShared(name: string, data: any): void {
            this.continuedId = '';
            this.fromLink = true;
            this.leftOpen = null;
            this.hasSave = false;
            this.stored = false;
            this.projectId = genId();
            this.name = name;
            this.data = toSerializable(data);
            this.loaded = true;
        },

        // Work that wasn't saved when its page closed, from its safety copy (item 84:
        // src/lib/storage/draft.ts), as it was and still not saved. `savedName`: the save it belongs
        // to (null: it was never saved); `stored`: whether it has a record at all.
        openDraft(work: Work, savedName: string | null, stored: boolean): void {
            this.continuedId = '';
            this.fromLink = work.fromLink;
            this.leftOpen = { savedName: savedName ?? '' };
            this.hasSave = savedName !== null;
            this.stored = stored;
            this.projectId = work.projectId;
            this.name = work.name;
            this.data = toSerializable(work.data);
            this.loaded = true;
        },

        // Set by useProjectSync (null to remove)
        setFlushHook(fn: (() => void) | null) {
            flushHook = fn;
        },

        // Set by useProjectSync (null to remove)
        setResetHook(fn: (() => any) | null) {
            resetHook = fn;
        },

        // Set by ProjectControls (null to remove)
        setUnsavedCheck(fn: (() => boolean) | null) {
            unsavedCheck = fn;
        },

        // Whether the open project has changes that aren't saved (the status dot)
        hasUnsavedChanges(): boolean {
            this.flushPending();
            return unsavedCheck ? unsavedCheck() : false;
        },

        // Make `data` include a settings change that hasn't settled yet. Call before reading
        // `data` for anything the user asked for (save, export, the unsaved-changes check).
        flushPending() {
            flushHook?.();
        },

        async save(): Promise<void> {
            if (!this.projectId) return;
            this.flushPending();

            const record: ProjectSnapshot = {
                projectId: this.projectId,
                meta: {
                    name: this.name,
                    // we only know "now" here; createdAt is whatever is persisted already
                    updatedAt: new Date().toISOString(),
                },
                data: toSerializable(this.data),
            };

            await saveProject(record);
            this.fromLink = false;
            this.leftOpen = null;
            this.hasSave = true;
            this.stored = true;
        },

        // File → Save a copy…: the settings as they are now (unsaved changes included) become a
        // project of their own, named `name`, and the one open now stays as it was last saved.
        // With `replaceId`, they're saved over that project instead (another saved project
        // with the same name, which the user agreed to replace). The new one is now the open one,
        // once it's written: one that can't be changes nothing (item 84).
        async saveAs(name: string, replaceId?: string): Promise<void> {
            this.flushPending();
            const id = replaceId ?? genId();
            const now = new Date().toISOString();
            await saveProject({
                projectId: id,
                meta: { name, createdAt: now, updatedAt: now },
                data: toSerializable(this.data),
            });
            this.continuedId = id;
            this.fromLink = false;
            this.leftOpen = null;
            this.hasSave = true;
            this.stored = true;
            this.projectId = id;
            this.name = name;
            this.loaded = true;
        },

        async list() {
            return listProjects();
        },
    },
});
