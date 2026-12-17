// src/stores/projectStore.ts
import { defineStore } from 'pinia';
import { saveProject, loadProject, listProjects } from '../lib/storage/projects';

const genId = (): string =>
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(16).slice(2)}`;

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
        // browser: it has no record in IndexedDB until Save. Cleared by save, Save as…, opening
        // and creating a project.
        fromLink: false as boolean,
    }),
    getters: {
        // The open project is the work that was open before, saved under a new name (Save as…)
        isContinued: (state) => !!state.projectId && state.projectId === state.continuedId,
    },
    actions: {
        // A new project, saved at once so it has a record. With `reset` (File → New, deleting the
        // open project) the settings go back to the factory's first and it starts from them; the
        // reset is done here, for this project only. Until item 74 a stored flag asked for it, and
        // when it was set after the new project was made (deleting the open project) it waited and
        // wiped the next project opened, saving it empty (the maintainer's note 26).
        async newProject(name = 'Untitled', initialData: any = {}, opts: { reset?: boolean } = {}): Promise<void> {
            if (opts.reset && resetHook) initialData = resetHook();
            this.continuedId = '';
            this.fromLink = false;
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

            await saveProject(record);
        },

        async load(projectId: string): Promise<boolean> {
            const snap = (await loadProject(projectId)) as ProjectSnapshot | null;
            if (!snap) return false;

            this.continuedId = ''; // opened, even if it's the one Save as… just wrote
            this.fromLink = false;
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
            this.projectId = genId();
            this.name = name;
            this.data = toSerializable(data);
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
        },

        // File → Save as…: the settings as they are now (unsaved changes included) become a
        // project of their own, named `name`, and the one open now stays as it was last saved.
        // With `replaceId`, they're saved over that project instead (another saved project
        // with the same name, which the user agreed to replace). The new one is now the open one.
        async saveAs(name: string, replaceId?: string): Promise<void> {
            this.flushPending();
            const id = replaceId ?? genId();
            this.continuedId = id;
            this.fromLink = false;
            this.projectId = id;
            this.name = name;
            this.loaded = true;
            const now = new Date().toISOString();
            await saveProject({
                projectId: this.projectId,
                meta: { name, createdAt: now, updatedAt: now },
                data: toSerializable(this.data),
            });
        },

        async list() {
            return listProjects();
        },
    },
});
