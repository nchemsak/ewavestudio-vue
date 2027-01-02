<!-- src/components/ProjectControls.vue -->
<template>
    <!-- PHONE MENU START
         Phone mode's ☰ menu (the plan's item 22, option C of three mockups): the whole screen.
         At the top the name (rename), Save with its dot, and ✕; on the left the actions as big
         tiles over the theme; on the right the saved songs, always shown (Open needs no page of
         its own), each with its date and a delete. The same component as the desktop's top bar,
         so both use the same Save, Open, Share and Import (PhoneLayout opens it; `menu`). The
         Simple view lays it out its own way (item 72: _playView.scss, "The ☰ menu"); `data-tile`
         gives each action its colour there. -->
    <div v-if="props.menu" class="pc-pm" role="region" aria-label="Song controls">
        <div class="pc-pm-head">
            <!-- The logo (item 93): its name too where there's room (the Simple view) -->
            <AppLogo class="pc-pm-logo" :words="props.play" label="Ephemeral Wave Studio" />
            <input v-model="nameDraft" class="pc-name" :disabled="!store.loaded" @change="rename"
                @keydown.enter.prevent="rename" aria-label="Song name" placeholder="Name this song" />
            <button class="pc-pm-save pc-primary" :disabled="!unsaved || status === 'saving'" @click="saveNow">
                <span v-if="status === 'saving'">Saving…</span>
                <span v-else-if="unsaved">Save</span>
                <span v-else>Saved</span>
                <span class="pc-dot" :class="dotClass" aria-hidden="true"></span>
            </button>
            <button class="pc-pm-x" aria-label="Close menu" title="Close" @click="emit('close')">✕</button>
        </div>

        <div class="pc-pm-body">
            <div class="pc-pm-left">
                <!-- The actions; Reset… asks first, in their place (two taps, and Undo brings it back) -->
                <div v-if="!resetAsk" class="pc-pm-tiles">
                    <button class="pc-pm-tile" data-tile="new" @click="newProject()">
                        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h8l4 4v14H6z" /><path d="M12 10v7M8.5 13.5h7" /></svg><span>New song</span></button>
                    <button class="pc-pm-tile" data-tile="saveas" :disabled="!store.loaded" @click="saveAs">
                        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 7h8l3 3v11H8z" /><path d="M5 17V4h8" /></svg><span>Save a copy…</span></button>
                    <button class="pc-pm-tile" data-tile="share" :disabled="!store.loaded" aria-label="Share a link" @click="shareLink">
                        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="17" cy="5.5" r="2.5" /><circle cx="6" cy="12" r="2.5" /><circle cx="17" cy="18.5" r="2.5" /><path d="m8.2 10.8 6.6-4M8.2 13.2l6.6 4" /></svg><span>Share a link</span></button>
                    <button class="pc-pm-tile" data-tile="audio" :disabled="!store.loaded || props.exporting" aria-label="Export audio…" @click="exportAudioFromMenu">
                        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h2M7 8v8M11 5v14M15 9v6M19 11v2" /></svg><span>{{ props.exporting ? 'Exporting…' : 'Export audio' }}</span></button>
                    <button class="pc-pm-tile" data-tile="export" :disabled="!store.loaded" @click="exportJson">
                        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v11M7.5 9.5 12 14l4.5-4.5" /><path d="M4 16v4h16v-4" /></svg><span>Download this song</span></button>
                    <button class="pc-pm-tile" data-tile="import" @click="triggerImport">
                        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4M7.5 8.5 12 4l4.5 4.5" /><path d="M4 16v4h16v-4" /></svg><span>Open a song file</span></button>
                    <!-- The whole synth: the Full view (item 51; phone mode's was "Desktop view" until
                         item 85: it's the one the Simple view goes to) -->
                    <button class="pc-pm-tile" data-tile="full"
                        :title="props.play ? 'The whole synth' : 'The whole synth, as on a computer'" @click="emit('desktop')">
                        <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="12" rx="1.5" /><path d="M9 20h6M12 16v4" /></svg><span>Full view</span></button>
                    <button class="pc-pm-tile pc-pm-danger" data-tile="reset" title="Start over with blank pads (Undo brings them back)" @click="resetAsk = true">
                        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3" /><path d="M4 4v4.5h4.5" /></svg><span>Reset…</span></button>
                </div>
                <div v-else class="pc-pm-reset">
                    <p>Start again with empty pads? Undo brings them back.</p>
                    <button class="pc-pm-tile pc-pm-danger" @click="resetAsk = false; emit('reset', false)">Clear pads</button>
                    <button class="pc-pm-tile pc-pm-danger" @click="resetAsk = false; emit('reset', true)">Pads and sound</button>
                    <button class="pc-pm-tile" @click="resetAsk = false">Cancel</button>
                </div>
                <div class="pc-pm-foot">
                    <ThemeToggle />
                    <!-- Only while the browser offers it -->
                    <button v-if="pwa.state.canInstall" class="pc-pm-install pc-pm-app" aria-label="Install app" title="Install app…" @click="installApp">
                        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 12v8a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h4M9 18h4M17 2v6m-3-3 3 3 3-3" /></svg><span>Install app…</span></button>
                    <!-- The guitar helper (item 98): turned on, it opens, and its key is in the top bar from then -->
                    <button class="pc-pm-install pc-pm-guitar" role="switch" :aria-checked="guitar.on ? 'true' : 'false'" aria-label="Guitar helper"
                        :title="guitar.on ? 'Guitar helper: on' : 'Guitar helper: the song’s chords, and where your fingers go'"
                        @click="setGuitar({ on: !guitar.on }); guitar.on && emit('guitar')"><GuitarIcon /></button>
                    <!-- The About panel (item 56): what the app is, help, feedback, privacy -->
                    <button class="pc-pm-install pc-pm-about" @click="emit('about')">About &amp; help</button>
                </div>
            </div>

            <!-- The saved projects: a tap opens one (the open one marked), ☆ stars it, its album's cover
                 moves it (item 84), 🗑 deletes; the Starred filter once one is starred, a search box once
                 the list is long (item 78). Clear all saves is in the Full view only (item 84): here it
                 sat under the last save's bin -->
            <div class="pc-pm-side" role="group" aria-label="Open">
                <div class="pc-pm-capbar">
                    <span class="pc-pm-cap">Open</span>
                    <input v-if="showFind" v-model="findQuery" type="search" class="pc-pm-find-box" placeholder="Find a save"
                        aria-label="Find a save" enterkeyhint="search" @keydown.enter.prevent="openFirstFound" />
                    <button v-if="showStarredFilter" type="button" class="pc-pm-find-starred"
                        :aria-pressed="starredOnly ? 'true' : 'false'" @click="toggleStarredOnly">★ Starred</button>
                </div>
                <div class="pc-pm-list">
                    <div v-if="projects.length" class="pc-albums">
                        <AlbumBar :saves="projects" :names="albums" :covers="covers" :album="album" @choose="showAlbum" @rename="renameAlbum" @picture="coverAlbum" />
                    </div>
                    <p v-if="restored" class="pc-restored" role="status">{{ restored }}</p>
                    <p v-if="projects.length === 0" class="pc-pm-empty">{{ noSaves }}</p>
                    <p v-else-if="shownProjects.length === 0" class="pc-pm-empty">{{ noneFound }}</p>
                    <div v-for="p in shownProjects" :key="p.projectId" class="pc-pm-proj" :class="{ cur: p.projectId === store.projectId }">
                        <button class="pc-pm-star" :class="{ on: p.meta?.starred }" :aria-pressed="p.meta?.starred ? 'true' : 'false'"
                            :aria-label="`Star ${p.meta?.name || 'Untitled'}`" @click.stop="toggleStar(p)">{{ p.meta?.starred ? '★' : '☆' }}</button>
                        <span class="pc-album" :class="{ wide: moving === p.projectId }">
                            <AlbumPick :album="p.meta?.album" :names="albums" :covers="covers" :full="fullAlbums" :save="p.meta?.name || 'Untitled'" :open="moving === p.projectId"
                                @open="moving = p.projectId" @close="moving = ''" @move="(to: any) => moveTo(p, to)" /></span>
                        <template v-if="moving !== p.projectId">
                            <button class="pc-pm-pname" :aria-current="p.projectId === store.projectId ? 'true' : undefined"
                                :aria-label="`Open ${p.meta?.name || 'Untitled'}, saved ${shortDate(p.meta?.updatedAt)}`"
                                @click="openProject(p.projectId, p.meta?.name)"><span>{{ p.meta?.name || 'Untitled' }}</span><small>{{ shortDate(p.meta?.updatedAt) }}</small></button>
                            <button class="pc-pm-del" :aria-label="`Delete ${p.meta?.name || 'Untitled'}`"
                                @click.stop="deleteOne(p.projectId, p.meta?.name)">🗑</button>
                        </template>
                    </div>
                </div>
                <!-- Where they live, and a copy of them (item 81); in its place, once, the reminder -->
                <div v-if="projects.length" class="pc-pm-keep" :class="{ ask: remind }">
                    <span :role="remind ? 'status' : undefined">{{ remind ? reminder : KEPT_HERE }}</span>
                    <button type="button" aria-label="Back up every song" @click="backupAll">Back up</button>
                    <button v-if="remind" type="button" @click="settleReminder('no')">No thanks</button>
                </div>
            </div>
        </div>

        <input ref="fileInput" type="file" multiple :accept="IMPORTS" class="pc-hidden" @change="onImport" />
        <div v-if="copiedOn" class="notice words" role="status">{{ shareToast }}</div>
        <div v-if="undoOn && deleted" class="notice" role="status">Deleted “{{ deleted.name }}”
            <button type="button" class="pt-btn pt-btn-sm" @click="undoDelete">Undo</button></div>
    </div>
    <!-- PHONE MENU END -->

    <div v-else class="pc-toolbar" :class="{ small: props.small }" role="region" aria-label="Song controls">
        <div class="pc-left">
            <!-- The logo (DrumSequencer passes it), at the top bar's left end -->
            <slot name="brand" />
            <!-- FILE MENU START
                 Item 110 (the maintainer's notes 14, 15 and 17 after PR 229; look A of three): an LCD list as
                 Roll a song's, larger, the page dark behind it. Save is in it; the rarer rows, with a file
                 in them, are in a second list, Song files. -->
            <div class="pc-file" :class="{ open: showFile }" ref="fileWrap">
                <div v-if="showFile" class="pc-dim" aria-hidden="true" @click="closeAllMenus"></div>
                <button class="pc-btn hw-cap" @click="toggleFileMenu" :aria-expanded="showFile ? 'true' : 'false'"
                    aria-haspopup="menu">
                    File ▾
                </button>

                <div v-if="showFile" ref="fileMenu" class="pc-menu pc-file-menu" role="menu" aria-label="File" tabindex="-1">
                    <!-- In a small window, whose top bar is the name's (item 120, the maintainer's pick) -->
                    <template v-if="props.small">
                        <div class="pc-pair" role="none">
                            <button class="pc-menu-row" role="menuitem" :disabled="!props.canUndo" @click="closeAllMenus(); emit('undo')">
                                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 14 4 9l5-5" /><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" /></svg>Undo</button>
                            <button class="pc-menu-row" role="menuitem" :disabled="!props.canRedo" @click="closeAllMenus(); emit('redo')">
                                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 14 5-5-5-5" /><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13" /></svg>Redo</button>
                        </div>
                        <div class="pc-menu-divider"></div>
                    </template>
                    <button class="pc-menu-row" role="menuitem" title="Shift-click to start from a copy of this one"
                        @click="newProject($event)">
                        New song
                    </button>

                    <div class="pc-has-sub" role="none" @pointerenter="onSubEnter($event, 'open')" @pointerleave="onSubLeave($event, 'open')">
                        <button ref="openKey" class="pc-menu-row" :class="{ on: showOpen }" role="menuitem" aria-haspopup="menu"
                            :aria-expanded="showOpen ? 'true' : 'false'" @pointerdown="subPressedBy = $event.pointerType"
                            @click.stop="toggleSub($event, 'open')" @keydown.right.prevent="openSub('open')">
                            Open a song<span class="pc-hint" aria-hidden="true">▸</span>
                        </button>

                        <div v-if="showOpen" ref="openMenu" class="pc-menu pc-open-submenu" role="menu" tabindex="-1"
                            @keydown.escape.stop.prevent="openSub(''); openKey?.focus({ preventScroll: true })">
                            <p v-if="restored" class="pc-restored" role="status">{{ restored }}</p>
                            <div v-if="projects.length === 0" class="pc-empty">{{ noSaves }}</div>

                            <!-- The three albums (item 84) -->
                            <div v-if="projects.length" class="pc-albums">
                                <AlbumBar :saves="projects" :names="albums" :covers="covers" :album="album" @choose="showAlbum" @rename="renameAlbum" @picture="coverAlbum" />
                            </div>

                            <!-- A search box once the list is long, and Starred once a save is (item 78) -->
                            <div v-if="projects.length && (showFind || showStarredFilter)" class="pc-find">
                                <input v-if="showFind" v-model="findQuery" type="search" class="pc-find-box" placeholder="Find a save"
                                    aria-label="Find a save" @keydown.enter.prevent="openFirstFound" />
                                <button v-if="showStarredFilter" type="button" class="pc-find-starred"
                                    :aria-pressed="starredOnly ? 'true' : 'false'" @click.stop="toggleStarredOnly">★ Starred</button>
                            </div>

                            <div v-if="projects.length" class="pc-list">
                                <div v-if="shownProjects.length === 0" class="pc-empty">{{ noneFound }}</div>
                                <div v-for="p in shownProjects" :key="p.projectId" class="pc-row">
                                    <button class="pc-star" :class="{ on: p.meta?.starred }" :aria-pressed="p.meta?.starred ? 'true' : 'false'"
                                        :aria-label="`Star ${p.meta?.name || 'Untitled'}`"
                                        :title="p.meta?.starred ? 'Starred: first in the list' : 'Star it: starred saves come first'"
                                        @click.stop="toggleStar(p)">{{ p.meta?.starred ? '★' : '☆' }}</button>
                                    <span class="pc-album" :class="{ wide: moving === p.projectId }">
                                        <AlbumPick :album="p.meta?.album" :names="albums" :covers="covers" :full="fullAlbums" :save="p.meta?.name || 'Untitled'"
                                            :open="moving === p.projectId" @open="moving = p.projectId" @close="moving = ''"
                                            @move="(to: any) => moveTo(p, to)" /></span>
                                    <template v-if="moving !== p.projectId">
                                        <button class="pc-menu-item" role="menuitem" @click="openProject(p.projectId, p.meta?.name)"
                                            :title="(p.meta?.name || 'Untitled') + ' • ' + formatDate(p.meta?.updatedAt)">
                                            <span class="pc-title">
                                                {{ p.meta?.name?.trim() || 'Untitled' }}
                                            </span>
                                            <span class="pc-meta">
                                                {{ shortDate(p.meta?.updatedAt) }}
                                            </span>
                                        </button>

                                        <button class="pc-del" title="Delete" :aria-label="`Delete ${p.meta?.name || 'Untitled'}`"
                                            @click.stop="deleteOne(p.projectId, p.meta?.name)">
                                            🗑
                                        </button>
                                    </template>
                                </div>

                                <div class="pc-menu-divider"></div>

                                <!-- (makes a backup first: item 84) -->
                                <button class="pc-menu-danger" role="menuitem" @click="clearAll">
                                    Clear all saves…
                                </button>
                            </div>

                            <!-- Where they live, and a copy of them (item 81) -->
                            <div v-if="projects.length" class="pc-keep" title="Clearing this browser's data deletes them, and another browser has its own. Open a song file brings a backup back.">
                                <span>{{ KEPT_HERE }}</span>
                                <button type="button" class="pc-find-starred" aria-label="Back up every song" @click.stop="backupAll">Back up</button>
                            </div>
                        </div>
                    </div>

                    <div class="pc-menu-divider"></div>

                    <button class="pc-menu-row" role="menuitem" @click="saveFromMenu" :disabled="!unsaved || status === 'saving'"
                        :aria-keyshortcuts="MAC ? 'Meta+S' : 'Control+S'">
                        Save<span class="pc-hint pc-keys" aria-hidden="true">{{ MAC ? '⌘ S' : 'Ctrl S' }}</span>
                    </button>

                    <!-- A copy under a new name, which becomes the open song; the original stays as it was
                         last saved -->
                    <button class="pc-menu-row" role="menuitem" @click="saveAs" :disabled="!store.loaded"
                        :title="saveAsTitle">
                        Save a copy…
                    </button>

                    <!-- This one under another name (item 115: a click on the name in the top bar did it before) -->
                    <button class="pc-menu-row" role="menuitem" @click="renameFromMenu" :disabled="!store.loaded">
                        Rename…
                    </button>

                    <div class="pc-menu-divider"></div>

                    <!-- The song packed into a link (src/lib/storage/share.ts): the share sheet
                         on a phone, else copied -->
                    <button class="pc-menu-row" role="menuitem" @click="shareLink" :disabled="!store.loaded"
                        title="A link that opens this song, for someone else or another device">
                        Share a link
                    </button>

                    <button class="pc-menu-row" role="menuitem" @click="exportAudioFromMenu"
                        :disabled="!store.loaded || props.exporting" :aria-busy="props.exporting ? 'true' : 'false'">
                        <template v-if="props.exporting">Exporting…</template>
                        <template v-else>Export audio or MIDI…</template>
                    </button>

                    <div class="pc-menu-divider"></div>

                    <div class="pc-has-sub" role="none" @pointerenter="onSubEnter($event, 'files')" @pointerleave="onSubLeave($event, 'files')">
                        <button ref="filesKey" class="pc-menu-row" :class="{ on: showFiles }" role="menuitem" aria-haspopup="menu"
                            :aria-expanded="showFiles ? 'true' : 'false'" @pointerdown="subPressedBy = $event.pointerType"
                            @click.stop="toggleSub($event, 'files')" @keydown.right.prevent="openSub('files')">
                            Song files<span class="pc-hint" aria-hidden="true">▸</span>
                        </button>

                        <div v-if="showFiles" ref="filesMenu" class="pc-menu pc-files-submenu" role="menu" aria-label="Song files"
                            @keydown.escape.stop.prevent="closeFiles" @keydown.left.prevent="closeFiles">
                            <!-- (Export file until item 86, then Save to a file: "A user may even be confused as
                                 to what "Save to a file" means") -->
                            <button class="pc-menu-row" role="menuitem" @click="exportJson" :disabled="!store.loaded"
                                title="This song as a file (.json), to keep or to open somewhere else">
                                Download this song
                            </button>

                            <!-- One song's .json file opens; a backup's .zip, or several files, go into the list -->
                            <button class="pc-menu-row" role="menuitem" @click="triggerImport"
                                title="A song's file (.json), or a whole backup (.zip): your saved songs stay as they are">
                                Open a song file…
                            </button>

                            <!-- Every saved song, each as its own .json file, in one .zip -->
                            <button class="pc-menu-row" role="menuitem" @click="backupAll"
                                title="Every saved song as a file, in one .zip, which Open a song file brings back">
                                Back up every song
                            </button>
                        </div>
                    </div>

                    <!-- On a phone where someone chose the full layout: back to phone mode -->
                    <template v-if="phone.onPhone.value && phone.full.value">
                        <div class="pc-menu-divider"></div>
                        <button class="pc-menu-row" role="menuitem" @click="closeAllMenus(); phone.setFull(false)">
                            Phone view
                        </button>
                    </template>

                    <!-- Only while the browser offers it (Chrome, Edge; not once installed) -->
                    <template v-if="pwa.state.canInstall">
                        <div class="pc-menu-divider"></div>
                        <button class="pc-menu-row" role="menuitem" @click="installApp"
                            title="Its own window and icon, and it works offline">
                            Install app…
                        </button>
                    </template>
                </div>
            </div>
            <!-- FILE MENU END -->

            <!-- data-keeps-brush: Undo and Redo don't put the Repeats brush down (DrumSequencer) -->
            <div v-if="!props.small" class="pc-history" data-keeps-brush>
                <button class="pc-btn pc-icon-btn hw-cap" :disabled="!props.canUndo" @click="emit('undo')"
                    aria-label="Undo" :title="undoTitle">
                    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                        <path d="M9 14 4 9l5-5" />
                        <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
                    </svg>
                </button>
                <button class="pc-btn pc-icon-btn hw-cap" :disabled="!props.canRedo" @click="emit('redo')"
                    aria-label="Redo" :title="redoTitle">
                    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                        <path d="m15 14 5-5-5-5" />
                        <path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13" />
                    </svg>
                </button>
            </div>

            <input ref="fileInput" type="file" multiple :accept="IMPORTS" class="pc-hidden" @change="onImport" />

            <!-- The messages, each in its turn (item 88, useNotices.ts). Share link's result: "Link copied"
                 (no other: a share sheet speaks for itself) -->
            <div v-if="copiedOn" class="notice words" role="status">{{ shareToast }}</div>
            <!-- A delete's Undo, for a few seconds -->
            <div v-if="undoOn && deleted" class="notice" role="status">Deleted “{{ deleted.name }}”
                <button type="button" class="pt-btn pt-btn-sm" @click="undoDelete">Undo</button></div>
            <!-- The one reminder to back up (item 81), until it's answered -->
            <div v-else-if="remindOn" class="notice" role="status">{{ reminder }}
                <button type="button" class="pt-btn pt-btn-sm" @click="backupAll">Back up</button>
                <button type="button" class="pt-btn pt-btn-sm" @click="settleReminder('no')">No thanks</button></div>
        </div>

        <!-- Whether the song is saved, and its name (item 115, the maintainer's note 3 after PR 232): a dot, green or
             yellow, beside Redo, where it stays whatever the name is, and the name in plain words. Neither is
             pressed: Save and Rename are in the File menu. (Item 110 had a word beside the dot, which a click saved,
             and the name a box to rename it in) -->
        <div class="pc-center" :class="{ waiting: !store.loaded }">
            <span class="pc-dot" :class="dotClass" role="img" :aria-label="dotWords" :title="dotWords"></span>
            <span class="pc-song" :class="{ none: !songName }" :title="songName || undefined">{{ songName || 'Unnamed song' }}</span>
        </div>

        <div class="pc-right">
            <!-- On a phone showing the Full view, the way back to the phone's (item 120; a pill over the page's corner
                 until then, which covered the pads) -->
            <button v-if="phone.onPhone.value && phone.full.value" type="button" class="pc-btn pc-icon-btn hw-cap pc-phone" aria-label="Phone view" title="Back to the phone view"
                @click="phone.setFull(false)"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><rect x="2.5" y="6.5" width="19" height="11" rx="2.5" /><path d="M18 11v2" /></svg></button>
            <!-- The gear (SettingsMenu.vue: Theme and MIDI), from DrumSequencer -->
            <slot name="tools-right" />
        </div>
    </div>
</template>




<script setup lang="ts">
import { ref, shallowRef, onMounted, onUnmounted, watch, computed, nextTick, defineAsyncComponent } from 'vue';
import { count } from '../lib/analytics';
import { say } from '../lib/say';
import { useProjectStore } from '../stores/projectStore';
import {
    listProjects as repoList,
    deleteProject as repoRemove,
    clearAllProjects as repoClearAll,
    getProjectRecord,
    restoreProject,
    setStarred,
    setAlbum,
    renameProject,
    BrokenProjectError,
    brokenProjectMessage
} from '../lib/storage/projects';
import { NoAnswerError } from '../lib/storage/db';
import { NewerVersionError, newerMessage } from '../lib/schema/projectSchema';
import { ALBUMS, albumCovers, albumNames, albumShown, isFull, setAlbumCovers, setAlbumNames, setAlbumShown, type Album, type Cover } from '../lib/storage/albums';
import { buildExportFile, downloadFile, downloadJson, importJson, importedName } from '../lib/storage/exportImport';
import { storageKey } from '../lib/storage/namespace';
import { shareUrl } from '../lib/storage/shareCode';
import { orderSaves, filterSaves, freshName, isName, isSaved, SEARCH_FROM, REMIND_FROM } from '../lib/storage/saveList';
import { usePwa } from '../composables/usePwa';
import { usePhoneMode } from '../composables/usePhoneMode';
import { useSafetyCopy } from '../composables/useSafetyCopy';
import { useLayer } from '../composables/useLayer';
import { useNotice } from '../composables/useNotices';
import { comparableProject } from '../lib/patterns/slots';
import { headingFor } from '../lib/menuAim';
import AppLogo from './AppLogo.vue';
import ThemeToggle from './ThemeToggle.vue';
import GuitarIcon from './GuitarIcon.vue';
import { guitar, setGuitar } from '../composables/useGuitar';

const store = useProjectStore();

const MAC = /Mac|iPod|iPhone|iPad/.test(navigator.platform);

// NAME START
// The song's name: '' while it has none (a first visit's is called "Untitled" in its record, which isn't
// one: saveList.ts). The ☰ menus have it in a box; the top bar in plain words, to read only, and File →
// Rename… asks for another (item 115). An empty one leaves the name as it was.
// A save's new name is its name at once, in the lists too, whatever else isn't saved yet; a song nobody
// has saved gets its first Save under it, without a question
const songName = computed(() => { const n = (store.name || '').trim(); return isName(n) || store.hasSave ? n : ''; });
const nameDraft = ref<string>(songName.value);
watch(songName, (v) => (nameDraft.value = v));
async function rename() {
    const name = nameDraft.value.trim(), id = store.projectId;
    if (!name || name === songName.value) { nameDraft.value = songName.value; return; }
    store.name = name;
    if (!store.hasSave) return;
    try {
        if (!(await renameProject(id, name)) || store.projectId !== id) return; // (its save is gone, or another song is open by now)
    } catch (err) {
        console.error('Not renamed:', err); // (the next Save writes it)
        return;
    }
    lastSavedName.value = name;
    if (showOpen.value || props.menuOpen) await refreshList();
}
async function renameFromMenu() {
    closeAllMenus();
    const entered = prompt('Rename this song:', songName.value);
    if (entered === null) return;
    nameDraft.value = entered;
    await rename();
    if (entered.trim()) say(`Renamed “${songName.value}”`);
}
// NAME END

const projects = ref<any[]>([]);
const showFile = ref(false);
// The list open beside a row of the File menu: the saved songs, or what's done with files (item 110)
type Sub = '' | 'open' | 'files';
const sub = ref<Sub>('');
const showOpen = computed({ get: () => sub.value === 'open', set: (on) => { sub.value = on ? 'open' : ''; } });
const showFiles = computed(() => sub.value === 'files');

const fileInput = ref<HTMLInputElement | null>(null);
const fileWrap = ref<HTMLElement | null>(null);
const fileMenu = ref<HTMLElement | null>(null);
const openMenu = ref<HTMLElement | null>(null);
const openKey = ref<HTMLElement | null>(null);
const filesMenu = ref<HTMLElement | null>(null);
const filesKey = ref<HTMLElement | null>(null);

const isNewUnsaved = ref<boolean>(false);
const lastSavedHash = ref<string>('');
const lastSavedName = ref<string>('');
// The project as it was made or opened (a new one's factory settings), so a New, Open or Import
// asks first only when there's work to lose (workAtRisk)
const startHash = ref<string>('');

// `menu`: phone mode's ☰ menu instead of the top bar (the plan's item 22), open while `menuOpen`
const props = defineProps<{ exporting?: boolean; canUndo?: boolean; canRedo?: boolean; menu?: boolean; menuOpen?: boolean; play?: boolean;
    small?: boolean }>(); // a small window's top bar (item 120)
const emit = defineEmits<{
    (e: 'guitar'): void; // the guitar helper, just turned on (item 98)
    (e: 'export-audio'): void; (e: 'undo'): void; (e: 'redo'): void;
    (e: 'close'): void; (e: 'desktop'): void; (e: 'reset', sound: boolean): void;
    (e: 'about'): void; // the ☰ menu's About & help (item 56)
}>();

// The phone's menu: the list of projects fresh each time it opens, and Reset's question gone
const resetAsk = ref(false);
watch(() => props.menuOpen, (open) => { resetAsk.value = false; if (open) refreshList(); });
// Closes the File menu, and the phone's menu with it (after an action that's done with it)
function done() { closeAllMenus(); if (props.menu) emit('close'); }

// A saved project's date in the lists: "Today 14:02", "Yesterday", "Nov 24"
function shortDate(ms?: number) {
    if (!ms || Number.isNaN(ms)) return '';
    const d = new Date(ms), now = new Date();
    const yesterday = new Date(now); yesterday.setDate(now.getDate() - 1);
    if (d.toDateString() === now.toDateString()) return `Today ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
    return d.toLocaleDateString([], d.getFullYear() === now.getFullYear() ? { month: 'short', day: 'numeric' } : { year: 'numeric', month: 'short', day: 'numeric' });
}

// Installing the app (src/composables/usePwa.ts): the browser's own install dialog
const pwa = usePwa();
const phone = usePhoneMode();
async function installApp() {
    done();
    const outcome = await pwa.install();
    if (outcome) count(outcome === 'accepted' ? 'app/installed' : 'app/install_declined');
}

// Opens the Export audio dialog (ExportDialog.vue, in DrumSequencer)
function exportAudioFromMenu() {
    count('export/opened');

    done();
    emit('export-audio');
}

function formatDate(ms?: number) {
    if (!ms || Number.isNaN(ms)) return '';
    try { return new Date(ms).toLocaleString(); } catch { return ''; }
}

// The saves can't be read (item 84): the browser won't let the app at them, or a newer version of the
// app keeps them now
const listProblem = ref('');
const noSaves = computed(() => listProblem.value || 'No saved songs yet. Save keeps this one here.');
const NOT_READ = 'This browser isn’t letting the app read your saves just now.';
async function refreshList() {
    let all: any[] = [];
    try {
        all = await repoList();
        listProblem.value = '';
    } catch (err) {
        console.error('Saves not read:', err);
        listProblem.value = err instanceof NewerVersionError ? newerMessage('This list') : NOT_READ;
    }
    projects.value = orderSaves(all.filter(isSaved));
    albums.value = albumNames();
    covers.value = albumCovers();
    // The reminder's count follows, and it goes when they do (a delete, Clear all)
    if (remind.value) remind.value = projects.value.length >= REMIND_FROM ? projects.value.length : 0;
}

// STARS START
// The Open lists' stars, Starred filter and search box (item 78, the maintainer's note 6; the order
// and search in src/lib/storage/saveList.ts). A row starred stays where it is until the list opens
// again (refreshList() orders it), so it doesn't jump from under the pointer. The filter and the
// search start empty each time the list opens; the album it was left on stays (item 115).
const findQuery = ref('');
const starredOnly = ref(false);
const showFind = computed(() => projects.value.length >= SEARCH_FROM);
// (still there while it's on, so it can be turned off when the last star goes)
const showStarredFilter = computed(() => starredOnly.value || projects.value.some((p) => p.meta?.starred));
const shownProjects = computed(() => filterSaves(projects.value, findQuery.value, starredOnly.value, album.value, moved.value));
const noneFound = computed(() => {
    const q = findQuery.value.trim();
    const where = album.value ? ` in “${albums.value[album.value - 1]}”` : '';
    if (q) return `No ${starredOnly.value ? 'starred ' : ''}saves${where} match “${q}”.`;
    if (starredOnly.value) return `No starred saves${where} yet: ☆ stars one.`;
    return `No songs${where} yet. Under All, press the square beside a save to put it here.`;
});
function resetFind() { findQuery.value = ''; starredOnly.value = false; lookIn(albumShown()); }
watch(showOpen, (open) => { resetFind(); if (!open) restored.value = ''; });
watch(() => props.menuOpen, (open) => { if (open) { resetFind(); restored.value = ''; } });
let counted = false;
watch(findQuery, (q) => { if (q.trim() && !counted) { counted = true; count('project/find'); } });
function toggleStarredOnly() {
    starredOnly.value = !starredOnly.value;
    if (starredOnly.value) count('project/starred_filter');
}
async function toggleStar(p: any) {
    const on = !p.meta?.starred;
    if (!(await setStarred(p.projectId, on))) return;
    p.meta = { ...p.meta, starred: on || undefined };
    if (on) count('project/star');
}
// Enter in the search box opens the first save found
function openFirstFound() {
    const first = shownProjects.value[0];
    if (first) openProject(first.projectId, first.meta?.name);
}
// STARS END

// ALBUMS START
// The three albums over the lists, and each save's cover, which moves it (item 84, the maintainer's
// note 1 after PR 206; what they are: src/lib/storage/albums.ts). A list opens where the last one was left,
// on an album or on All (item 115, note 5 after PR 232). An album takes ten songs (note 6). A save
// moved out of the album showing stays in its place until the list opens again, or another album is
// chosen, as a starred one does. What's on the screen is a chunk of its own, fetched as a menu opens.
const loadAlbums = () => import('./albums/albumParts');
const AlbumBar = defineAsyncComponent(() => loadAlbums().then((m) => m.AlbumBar));
const AlbumPick = defineAsyncComponent(() => loadAlbums().then((m) => m.AlbumPick));
const albums = ref(albumNames());
const covers = ref(albumCovers());
const album = ref<number>(albumShown()); // the one showing; 0: every save
const moving = ref(''); // the save whose row shows the albums to choose from
const moved = ref(new Set<string>());
const fullAlbums = computed(() => ALBUMS.filter((n) => isFull(projects.value, n)));
function lookIn(n: number) {
    album.value = n;
    moving.value = '';
    moved.value.clear();
}
function showAlbum(n: number) {
    lookIn(n);
    setAlbumShown(n);
    if (n) count('project/album_filter');
}
async function moveTo(p: any, to: Album | null) {
    if (!(await setAlbum(p.projectId, to))) { await refreshList(); return; } // (gone, or another tab has filled it)
    p.meta = { ...p.meta, album: to ?? undefined };
    moved.value.add(p.projectId);
    if (to) count('project/album');
}
function renameAlbum(n: number, name: string) {
    albums.value = setAlbumNames(albums.value.map((was, i) => (i === n - 1 ? name : was)));
    count('project/album_name');
}
function coverAlbum(n: number, cover: Cover) {
    covers.value = setAlbumCovers(covers.value.map((was, i) => (i === n - 1 ? cover : was)));
    count('project/album_picture');
}
// ALBUMS END

function toggleFileMenu() {
    showFile.value = !showFile.value;
    if (!showFile.value) sub.value = '';
    if (showFile.value) refreshList();
}
function closeAllMenus() { sub.value = ''; showFile.value = false; }
// The keyboard goes into the menu: ↑ ↓ or Tab through its rows, → for a row's own list, Escape back out
// (useLayer.ts, item 86)
useLayer(showFile, () => fileMenu.value, closeAllMenus, { list: true });
// A computer's Open list stops at the window's bottom with its own scroll bar (item 74, note 3:
// a long one ran past it, and the page's scroll bar came and went, shifting the app). The phone's
// list has its own height (the media rule below).
watch([showOpen, projects], () => nextTick(() => {
    const el = openMenu.value;
    if (!el) return;
    const at = el.getBoundingClientRect();
    el.style.setProperty('--open-max', `${Math.max(160, Math.floor(innerHeight - at.top - 12))}px`);
    el.style.setProperty('--open-w', `${Math.max(260, Math.floor(innerWidth - at.left - 12))}px`);
}));

// A mouse opens a row's list by coming over the row, so its click leaves it open (item 85: it shut it);
// a finger's tap, a pen's and Enter open and shut it
let subPressedBy = '';
function toggleSub(e: MouseEvent, which: Sub) {
    openSub(sub.value !== which || (e.detail > 0 && subPressedBy === 'mouse') ? which : '');
}
function openSub(which: Sub) {
    sub.value = which;
    if (which === 'open') refreshList();
}
function closeFiles() { openSub(''); filesKey.value?.focus({ preventScroll: true }); }

// Leaving "Open a song ▸" on the way to its list ("menu aim"): a mouse moved diagonally down and right
// crosses the rows under it (Save…, and Song files, which has a list too) before it reaches the list, so
// the list stays open while the pointer is still heading for it: inside the triangle between where it
// left the row and the list's left edge, for up to AIM_MS. Anywhere else, or once that time is up, it
// closes, for the list of the row it's on by then, if that has one.
const AIM_MS = 600;
let aimFrom: { x: number; y: number } | null = null;
let aimTimer: ReturnType<typeof setTimeout> | null = null;
let over: Sub = ''; // the row with a list the mouse is on
const subMenu = () => (showOpen.value ? openMenu.value : filesMenu.value);
function stopAim() {
    if (aimTimer) clearTimeout(aimTimer);
    aimTimer = null;
    aimFrom = null;
    document.removeEventListener('pointermove', onAimMove);
}
function endAim() { stopAim(); openSub(over); }
function headingForList(x: number, y: number) {
    const r = subMenu()?.getBoundingClientRect();
    if (!r || !aimFrom) return false;
    return headingFor(x, y, aimFrom, r);
}
function onAimMove(e: PointerEvent) {
    if (!headingForList(e.clientX, e.clientY)) endAim();
}

// (only a mouse's: a finger or a pen taps)
function onSubEnter(e: PointerEvent, which: Sub) {
    if (e.pointerType === 'touch' || e.pointerType === 'pen') return;
    over = which;
    if (sub.value !== which && headingForList(e.clientX, e.clientY)) return; // (only crossed)
    stopAim();
    openSub(which);
}
function onSubLeave(e: PointerEvent, which: Sub) {
    if (e.pointerType === 'touch' || e.pointerType === 'pen') return;
    over = '';
    if (sub.value !== which) return;
    // Left into the list itself (it sits inside the row's element): nothing to do
    const to = e.relatedTarget as Node | null, list = subMenu();
    if (to && list?.contains(to)) return;
    // Typing in its search box (item 78): it stays open until a click elsewhere or Escape
    if (document.activeElement instanceof HTMLInputElement && list?.contains(document.activeElement)) return;
    stopAim();
    aimFrom = { x: e.clientX, y: e.clientY };
    if (!headingForList(e.clientX + 1, e.clientY)) { aimFrom = null; openSub(''); return; }
    document.addEventListener('pointermove', onAimMove);
    aimTimer = setTimeout(endAim, AIM_MS);
}
onUnmounted(stopAim);

async function openProject(id: string, name?: string) {
    const label = (name?.trim() || 'Untitled');
    if (!keepWork(id === store.projectId ? `Go back to “${label}” as it was last saved` : `Open “${label}”`)) return;
    try {
        await store.load(id);
    } catch (err) {
        // A project that fails the project check isn't opened; the current one stays
        if (!(err instanceof BrokenProjectError)) throw err;
        console.error(err, (err as any).cause);
        closeAllMenus();
        alert(brokenProjectMessage(err, 'This song', 'The one you have open is unchanged.'));
        return;
    }
    isNewUnsaved.value = false;
    say(`Opened “${label}”`);
    done();
    nextTick(() => {
        lastSavedHash.value = hashOf(store.data);
        lastSavedName.value = store.name || '';
    });
}

function onDocPointerDown(e: Event) {
    if (!showFile.value) return;
    const t = e.target as Node;
    const inFile = fileWrap.value && fileWrap.value.contains(t);
    if (!inFile) closeAllMenus(); // (the dark page behind it is in there too, and closes it by a click)
}
onMounted(() => { document.addEventListener('pointerdown', onDocPointerDown, true); });
onUnmounted(() => { document.removeEventListener('pointerdown', onDocPointerDown, true); });

async function deleteOne(id: string, name?: string) {
    const label = (name?.trim() || 'Untitled');
    if (!confirm(`Delete “${label}”?`)) return;

    const deletingCurrent = id === store.projectId;
    const record = await getProjectRecord(id); // kept for Undo
    await repoRemove(id);

    if (deletingCurrent) {
        // A new, empty project takes its place (its own reset: nothing waits for the next one
        // opened, which until item 74 was wiped; the maintainer's note 26)
        await store.newProject('', {}, { reset: true });
        isNewUnsaved.value = true;
        nextTick(() => {
            lastSavedHash.value = '__new__';
            lastSavedName.value = '';
            nameDraft.value = '';
        });
    }
    await refreshList();
    if (record) offerUndoDelete(label, record, deletingCurrent);
}

// DELETE UNDO START
// "Deleted “Name” · Undo" for a few seconds after a delete: Undo puts the saved project back
// as it was (its record, dates included) and, if it was the open one, opens it again.
const UNDO_DELETE_MS = 8000;
// shallow: the record goes back into IndexedDB as it came, never as a reactive proxy (which can't be stored)
const deleted = shallowRef<{ name: string; record: any; wasOpen: boolean } | null>(null);
let deletedTimer: ReturnType<typeof setTimeout> | null = null;
function offerUndoDelete(name: string, record: any, wasOpen: boolean) {
    deleted.value = { name, record, wasOpen };
    shareToast.value = '';
    if (deletedTimer) clearTimeout(deletedTimer);
    deletedTimer = setTimeout(() => { deleted.value = null; }, UNDO_DELETE_MS);
}
async function undoDelete() {
    const d = deleted.value;
    if (!d) return;
    deleted.value = null;
    if (deletedTimer) clearTimeout(deletedTimer);
    await restoreProject(d.record);
    if (d.wasOpen) await openProject(d.record.projectId, d.name);
    await refreshList();
}
onUnmounted(() => { if (deletedTimer) clearTimeout(deletedTimer); });
const undoOn = useNotice('undo', () => !!deleted.value);
// DELETE UNDO END

// BACKUP START
// File → Song files → Back up every song: every saved (named) one as its own .json file, the same as
// Download this song makes, in one .zip; Open a song file brings it back, whole (item 81) or one
// file of it. src/lib/storage/backup.ts, a chunk of its own, fetched as a menu opens
const loadBackup = () => import('../lib/storage/backup');
// The .zip, downloaded; false with no save to put in it
async function downloadBackup(): Promise<boolean> {
    const { backupZip, backupFileName } = await loadBackup();
    const zip = backupZip((await repoList()) as any[]);
    if (!zip) return false;
    downloadFile(backupFileName(new Date()), zip, 'application/zip');
    settleReminder('made');
    return true;
}
async function backupAll() {
    let none = 'There are no saved songs to back up yet.';
    const made = await downloadBackup().catch((err) => { console.error('Backup failed:', err); none = NOT_READ; return false; });
    done();
    if (made) count('project/backup');
    else alert(none);
}

// One reminder (item 81, the maintainer's note 5: are the saves gone if I clear the browser?):
// after a save that makes REMIND_FROM of them, with no backup made yet. It stays until it's
// answered; a backup made or brought back, or a No, and it never comes again (`backup-reminder`).
const REMINDER_KEY = storageKey('backup-reminder');
const remind = ref(0); // how many saves there are, while it asks
const reminder = computed(() => `Your ${remind.value} saves are in this browser only: clearing its data deletes them.`);
function settleReminder(answer: 'made' | 'no') {
    remind.value = 0;
    try { localStorage.setItem(REMINDER_KEY, answer); } catch { /* private mode */ }
}
// (in the ☰ menu it's at the list's foot)
const remindOn = useNotice('backup', () => remind.value > 0 && !props.menu);
async function maybeRemind() {
    try {
        // (where a No can't be kept, it doesn't ask)
        if (localStorage.getItem(REMINDER_KEY)) return;
        const saves = ((await repoList()) as any[]).filter(isSaved).length;
        if (saves < REMIND_FROM) return;
        if (!remind.value) count('project/backup_reminder');
        remind.value = saves;
    } catch { /* the save itself is done */ }
}

// Where the saves live, at the list's foot (item 81). Safari, and every browser on an iPhone or iPad,
// deletes a site's data after seven days of use without a visit to it, unless it's on the Home Screen
// (item 84; WebKit's own words: https://webkit.org/?p=10218)
const KEPT_HERE = navigator.vendor.startsWith('Apple') && !pwa.state.standalone
    ? 'Only in this browser, which may delete them after a week away'
    : 'Saved in this browser only';
// BACKUP END

// File → Open → Clear all saves… (the Full view's only): a backup first, downloaded before it asks, as
// there's no undo (item 84)
async function clearAll() {
    if (!keepWork('Clear all saves')) return;
    const n = projects.value.length;
    let safe = false;
    try { safe = await downloadBackup(); } catch (err) { console.error('Backup failed:', err); }
    if (safe) await new Promise((r) => setTimeout(r, 800)); // (the question would hold the download up)
    if (!confirm(safe
        ? `A backup with your ${n} save${n === 1 ? '' : 's'} was just downloaded. Delete ${n === 1 ? 'it' : 'them all'} from this browser? There is no undo.`
        : `Delete your ${n} save${n === 1 ? '' : 's'} from this browser? There is no undo, and no backup could be made.`)) return;
    await repoClearAll();
    await store.newProject('', {}, { reset: true });
    isNewUnsaved.value = true;
    nextTick(() => {
        lastSavedHash.value = '__new__';
        lastSavedName.value = '';
        nameDraft.value = '';
    });
    await refreshList();
    closeAllMenus();
}

async function newProject(evt?: MouseEvent) {
    const duplicate = !!evt?.shiftKey;
    if (!keepWork(duplicate ? 'Copy it into a new song' : 'Start a new song')) return;

    let initialData: any = {};
    if (duplicate) {
        const cloned = JSON.parse(JSON.stringify(store.data ?? {}));
        if (cloned && typeof cloned === 'object') {
            const keepStepLen = (cloned as any)?.ui?.stepLength;
            (cloned as any).ui = keepStepLen ? { stepLength: keepStepLen } : {};
        }
        initialData = cloned;
    }

    // store.newProject sets the new id at once, then saves. If another project replaces this
    // one before that save finishes (an import right after New), leave the newer one's name
    // and saved state alone.
    const creating = store.newProject('', initialData, { reset: !duplicate });
    const id = store.projectId;
    await creating;
    if (store.projectId === id) {
        isNewUnsaved.value = true;
        nextTick(() => {
            lastSavedHash.value = '__new__';
            lastSavedName.value = '';
            nameDraft.value = '';
        });
    }

    done();
}

type Status = 'saving' | 'saved';
const status = ref<Status>('saved');

const saveAsTitle = `This song under a new name, which you go on with (${MAC ? '⇧⌘S' : 'Ctrl+Shift+S'})`;
const undoTitle = MAC ? 'Undo (⌘Z)' : 'Undo (Ctrl+Z)';
const redoTitle = MAC ? 'Redo (⇧⌘Z)' : 'Redo (Ctrl+Y)';
// Which pattern slot is showing (or the chain playing through them) isn't an unsaved change
// (comparableProject() in src/lib/patterns/slots.ts)
function hashOf(obj: unknown): string { try { return JSON.stringify(comparableProject(obj)); } catch { return ''; } }
const currentHash = computed(() => hashOf(store.data));
const nameDirty = computed(() => (store.name || '') !== (lastSavedName.value || ''));
const dirty = computed(() =>
    store.loaded && (isNewUnsaved.value || currentHash.value !== lastSavedHash.value || nameDirty.value)
);
// What the dot says, and whether there's something to save: a song nobody has saved isn't,
// though nothing in it may have changed since it opened (a first visit's beat; it said "Saved" until item 110)
const unsaved = computed(() => store.loaded && (dirty.value || !store.hasSave));
const dotClass = computed(() => (unsaved.value ? 'unsaved' : 'saved'));
const dotWords = computed(() => (unsaved.value ? 'Not saved' : 'Saved'));

// Changes a New, Open or Import would throw away: since the last save, or since a project that
// was never saved was made (a File → New with nothing done to it has nothing to lose; the dot
// still shows it as unsaved)
const workAtRisk = computed(() => store.loaded &&
    (currentHash.value !== (isNewUnsaved.value ? startHash.value : lastSavedHash.value) || nameDirty.value));
// ...which has a safety copy meanwhile (item 84)
useSafetyCopy(() => workAtRisk.value, () => currentHash.value);
// The dot on the Simple view's and the phone's ☰ (item 84): Save is behind it there. A new, empty
// project has none; a share link's song does, as it isn't kept until it's saved
watch(() => dirty.value && (workAtRisk.value || store.fromLink), (v) => { store.unsaved = v; }, { immediate: true });
// Asks before `what` replaces unsaved work; true to go ahead (no work to lose: no question)
function keepWork(what: string): boolean {
    store.flushPending(); // a change made just now counts
    if (!workAtRisk.value) return true;
    return confirm(`${songName.value ? `“${songName.value}”` : 'This song'} has changes that aren't saved. ${what} anyway?`);
}

// While the dot shows unsaved changes, ask before the page is closed or reloaded
function onBeforeUnload(e: BeforeUnloadEvent) {
    store.flushPending(); // a change made just now counts
    if (!dirty.value) return;
    e.preventDefault();
    e.returnValue = ''; // older browsers only show the prompt when this is set
}
onMounted(() => window.addEventListener('beforeunload', onBeforeUnload));
store.setUnsavedCheck(() => dirty.value);
onUnmounted(() => store.setUnsavedCheck(null));
onUnmounted(() => window.removeEventListener('beforeunload', onBeforeUnload));


// A first Save asks for a name, with one filled in, so OK is enough. (Until item 84 a first visit's
// project, called "Untitled", was saved under that with no question, and no list showed it.) '' if
// it's cancelled. A browser that shows no questions (one inside another app, or one told to show no
// more of them) cancels by itself, sooner than anyone could: Save then takes the name it proposed.
const BY_ITSELF_MS = 50;
async function nameToSave(): Promise<string> {
    const name = (store.name || '').trim();
    if (store.hasSave ? name : isName(name)) return name;
    const proposed = isName(lastSavedName.value) ? lastSavedName.value : freshName(await savesHere());
    const at = performance.now();
    const entered = prompt('Name your song:', proposed);
    if (entered === null && performance.now() - at > BY_ITSELF_MS) return '';
    return entered?.trim() || proposed;
}
const savesHere = async (): Promise<any[]> => { try { return ((await repoList()) as any[]).filter(isSaved); } catch { return []; } };

// It couldn't be saved as `name`: why, in plain words, and a way to keep it (item 84)
function saveFailed(err: unknown, name: string) {
    console.error('Save failed:', err);
    const why = err instanceof NewerVersionError
        ? 'A newer version of the app keeps your saves now, so this one leaves them alone.'
        : err instanceof NoAnswerError
            ? 'This browser couldn’t save your song: its storage isn’t answering. Closing the browser and opening it again should help.'
            : 'This browser couldn’t save your song. Its storage may be full, or set to keep nothing for this site.';
    if (confirm(`${why} Your music is still here. Download it as a file?`)) exportAs(name);
}

async function saveNow() {
    if (!store.loaded || status.value === 'saving') return;
    store.flushPending(); // include a change that hasn't reached the store yet
    if (!unsaved.value) return;

    status.value = 'saving';
    try {
        const name = await nameToSave();
        if (!name) return;
        store.name = nameDraft.value = name; // (kept if the save fails: the next one needn't ask)
        store.flushPending();
        const hash = currentHash.value;
        await store.save();
        lastSavedHash.value = hash;
        lastSavedName.value = name;
        isNewUnsaved.value = false;
        say(`Saved “${name}”`);
        pwa.keepProjects(); // ask the browser to keep saved projects when the disk runs low
        if (showOpen.value || showFile.value || props.menuOpen) await refreshList();
        maybeRemind();
    } catch (err) {
        saveFailed(err, store.name);
    } finally {
        status.value = 'saved';
    }
}
// (the File menu goes first: a first Save asks for a name over the page)
function saveFromMenu() { closeAllMenus(); saveNow(); }
defineExpose({ saveNow }); // (the notice of work left unsaved: ShareNotice.vue)

// SAVE AS START
// File → Save a copy… (Ctrl/Cmd+Shift+S; "Save as…" until item 110): the settings as they are now, unsaved changes included,
// saved as a new project under a new name, which becomes the open one (store.saveAs()). The
// project open before stays as it was last saved. A name another saved project has replaces
// that one, once confirmed; this project's own name is a plain Save.
const sameName = (a?: string, b?: string) => (a ?? '').trim().toLowerCase() === (b ?? '').trim().toLowerCase();

async function saveAs() {
    if (!store.loaded || status.value === 'saving') return;
    closeAllMenus();
    store.flushPending();

    const current = (store.name || '').trim();
    const saves = await savesHere();
    const proposed = isName(current) ? `${current} copy` : freshName(saves);
    const entered = prompt('Save a copy of this song, named:', proposed);
    if (entered === null) return;
    const name = entered.trim() || proposed;

    // Its own name, on a project that is saved under it: nothing to copy, so it's a Save
    if (store.hasSave && sameName(name, lastSavedName.value) && sameName(name, current)) {
        await saveNow();
        return;
    }
    const clash = saves.find((p: any) => p.projectId !== store.projectId && sameName(p.meta?.name, name));
    if (clash && !confirm(`“${clash.meta.name}” already exists. Replace it with this song?`)) return;

    status.value = 'saving';
    try {
        store.flushPending();
        const hash = currentHash.value;
        await store.saveAs(name, clash?.projectId);
        nameDraft.value = name;
        lastSavedHash.value = hash;
        lastSavedName.value = name;
        isNewUnsaved.value = false;
        say(`Saved “${name}”`);
        pwa.keepProjects();
        if (props.menuOpen) await refreshList();
        count('project/save_as');
        maybeRemind();
    } catch (err) {
        saveFailed(err, name);
    } finally {
        status.value = 'saved';
    }
}
// SAVE AS END

// What's open now, as it was saved, opened or made: what the dot and the questions go by
function setBaseline() {
    const left = store.leftOpen;
    // (work an earlier page left unsaved, item 84: it isn't saved, whatever it's compared with)
    lastSavedHash.value = startHash.value = left ? '__left__' : hashOf(store.data);
    lastSavedName.value = left ? left.savedName : store.name || '';
    // A share link's copy is unsaved until it's saved, name or not
    isNewUnsaved.value = left ? !store.hasSave : !store.name || store.fromLink;
}
onMounted(() => {
    if (store.loaded) setBaseline();
    watch(() => store.projectId, () => nextTick(setBaseline));
});

function exportAs(name: string) {
    store.flushPending();
    const file = buildExportFile({ projectId: store.projectId, name, data: store.data });
    downloadJson(file, `${name || 'song'}.json`);
    done(); // as every other File item does: the menu doesn't stay open over the page
}
function exportJson() { exportAs(store.name); }
function triggerImport() { fileInput.value?.click(); }

// SHARE LINK START
// File → Share a link: the song as it is now (unsaved changes included), packed into the
// link's fragment (src/lib/storage/share.ts). A touch device gets its share sheet
// (navigator.share); a computer gets the link copied (Windows' and macOS' share sheets suit a
// link less than the clipboard does), and if that's refused, a box to copy it from.
// Opening a link: useProjectSync.
const shareToast = ref('');
// The code's packing is a chunk of its own (item 78), fetched as a menu opens, before Share a link
const loadShare = () => import('../lib/storage/share');
function preloadShare() { loadShare().then((m) => m.preloadShare()).catch(() => {}); }
// (and the backup's, item 81, and the albums', item 84)
watch(() => showFile.value || !!props.menuOpen, (open) => { if (open) { preloadShare(); loadBackup().catch(() => {}); loadAlbums().catch(() => {}); } });
let shareToastTimer: ReturnType<typeof setTimeout> | null = null;
function showShareToast(msg: string) {
    shareToast.value = msg;
    if (shareToastTimer) clearTimeout(shareToastTimer);
    shareToastTimer = setTimeout(() => { shareToast.value = ''; }, 3000);
}
onUnmounted(() => { if (shareToastTimer) clearTimeout(shareToastTimer); });
const copiedOn = useNotice('copied', () => !!shareToast.value);

async function shareLink() {
    if (!store.loaded) return;
    closeAllMenus();
    store.flushPending();
    const name = (store.name || '').trim();
    const { buildSharePayload, encodeShare } = await loadShare();
    const url = shareUrl(window.location.href, await encodeShare(buildSharePayload(name, store.data)));
    const touch = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
    const nav: any = navigator;
    if (touch && typeof nav.share === 'function') {
        try {
            await nav.share({ title: name || 'Ephemeral Wave Studio', url });
            count('share/made');
            return;
        } catch (err: any) {
            if (err?.name === 'AbortError') return; // closed the share sheet
            // else copy it instead
        }
    }
    try {
        await navigator.clipboard.writeText(url);
        showShareToast('Link copied: it opens this song as it is now');
        count('share/made');
    } catch {
        window.prompt('Copy this link:', url);
        count('share/made');
    }
}
// SHARE LINK END

// IMPORT START
// File → Song files → Open a song file…: one project's .json file opens, as a new save. A backup's .zip, or several
// files at once (Safari unpacks a downloaded .zip by itself), go into the list instead (item 81):
// a save already there stays as it is, stars and albums come back, the open project stays open, and
// the list says what came of it.
const IMPORTS = '.json,application/json,.zip,application/zip,application/x-zip-compressed';
const restored = ref('');
async function onImport(e: Event) {
    const input = e.target as HTMLInputElement;
    const files = [...(input.files ?? [])];
    input.value = ''; // so the same file can be chosen again
    if (!files.length) return;
    if (files.length > 1 || /\.zip$/i.test(files[0].name) || files[0].type.includes('zip')) await bringBack(files);
    else if (keepWork(`Open “${files[0].name}”`)) await openFile(files[0]);
}
async function openFile(file: File) {
    try {
        const normalized = await importJson(file);
        // Same guard as in newProject(): skip if another project replaced this one meanwhile
        const importing = store.newProject(importedName(normalized, file.name), normalized.data);
        const id = store.projectId;
        await importing;
        // A file from Back up every song keeps its save's ☆ (item 78) and album (item 84)
        const { starred, album: was } = normalized?.meta ?? {};
        if (store.hasSave && (starred || was)) await (await loadBackup()).restoreMarks(id, normalized.meta);
        if (store.projectId === id) {
            isNewUnsaved.value = !store.hasSave;
            nextTick(() => {
                lastSavedHash.value = hashOf(store.data);
                lastSavedName.value = store.name || '';
            });
        }
        done();
    } catch (err) {
        console.error('Import failed:', err);
        alert(err instanceof NewerVersionError ? newerMessage(`“${file.name}”`) : 'Import failed: invalid or unsupported file.');
    }
}
async function bringBack(files: File[]) {
    try {
        const { restoreSaves, restoreMessage } = await loadBackup();
        const r = await restoreSaves(files);
        if (!r.added && !r.same && !r.kept.length) {
            alert(r.newer ? newerMessage('That file') : r.failed.length ? 'Import failed: invalid or unsupported file.'
                : 'Import failed: there are no saved songs in that file.');
            return;
        }
        // The list, with what was added in it (the ☰ menu's is always there), so on All
        if (!props.menu) showFile.value = showOpen.value = true;
        await refreshList();
        lookIn(0);
        restored.value = restoreMessage(r);
        if (!r.added) return;
        settleReminder('made'); // these files are a copy
        pwa.keepProjects();
        count('project/restore');
    } catch (err) {
        console.error('Import failed:', err);
        alert('This browser couldn’t keep what’s in that file. Its storage may be full. The saves you had are as they were.');
    }
}
// IMPORT END

function onKeydown(e: KeyboardEvent) {
    const isSave = (MAC ? e.metaKey : e.ctrlKey) && e.key.toLowerCase() === 's';
    if (isSave) { e.preventDefault(); e.shiftKey ? saveAs() : saveNow(); }
}
onMounted(() => { window.addEventListener('keydown', onKeydown); });
onUnmounted(() => { window.removeEventListener('keydown', onKeydown); });
</script>

<style scoped>
/* PHONE MENU: the whole screen (PhoneLayout's .pl-menu holds it). A head, then the tiles and
   theme beside the projects, three fifths to two; nothing scrolls but a long list of projects */
.pc-pm {
    height: 100%;
    display: flex;
    flex-direction: column;
    gap: 8px;
    color: var(--pt-text);
    font-family: var(--pt-font);
}

.pc-pm-head {
    flex: none;
    display: flex;
    align-items: center;
    gap: 8px;
}

/* The logo at the head's left; its words (the Simple view's) go where the project's name needs the room */
.pc-pm-logo {
    --logo-size: 34px;
    flex: none;
    margin-right: 4px;
}

@media (max-width: 767.98px) {
    .pc-pm-logo :deep(.al-words) {
        display: none;
    }
}

.pc-pm .pc-name {
    flex: 1;
    width: auto;
    max-width: none;
    min-width: 0;
    height: 38px;
    padding: 0 12px;
    border-radius: 10px;
    border: 1px solid color-mix(in oklab, var(--pt-btn-border), transparent 40%);
    background: var(--pt-inset);
    color: var(--pt-text);
    font: inherit;
    font-size: 15px;
}

.pc-pm-save {
    position: relative;
    flex: none;
    height: 38px;
    min-width: 92px;
    padding: 0 18px;
    border: 0;
    border-radius: 10px;
    font: inherit;
    font-size: 14px;
    font-weight: 700;
    color: #fff;
    background: hsl(var(--pt-accent) 70% 50%);
}

.pc-pm-save:disabled {
    background: var(--pt-inset);
    color: var(--pt-muted);
    box-shadow: inset 0 0 0 1px color-mix(in oklab, var(--pt-btn-border), transparent 55%);
}

.pc-pm-save .pc-dot {
    position: absolute;
    top: 5px;
    right: 5px;
}

.pc-pm-x {
    flex: none;
    width: 40px;
    height: 38px;
    border-radius: 10px;
    background: var(--pt-inset);
    color: var(--pt-text);
    border: 1px solid color-mix(in oklab, var(--pt-btn-border), transparent 55%);
    font: inherit;
    font-size: 15px;
}

.pc-pm-body {
    flex: 1;
    min-height: 0;
    display: grid;
    grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
    gap: 12px;
}

.pc-pm-left {
    min-height: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
}

.pc-pm-tiles {
    flex: 1;
    min-height: 0;
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    grid-template-rows: repeat(2, minmax(0, 1fr));
    gap: 6px;
}

.pc-pm-tile {
    min-width: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 5px;
    padding: 4px;
    border-radius: 11px;
    border: 1px solid color-mix(in oklab, var(--pt-btn-border), transparent 60%);
    background: var(--pt-inset);
    color: var(--pt-text);
    font: inherit;
    font-size: 12px;
    line-height: 1.15;
    text-align: center;
}

/* (a name on one line leaves room for two, so the icons stand in a row: item 110) */
.pc-pm-tile span {
    min-height: 2lh;
}

.pc-pm-tile:active:not(:disabled) {
    transform: translateY(1px);
    background: color-mix(in oklab, var(--pt-inset), var(--pt-text) 8%);
}

.pc-pm-tile:disabled {
    opacity: .45;
}

.pc-pm-tile svg {
    width: 24px;
    height: 24px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.6;
    stroke-linecap: round;
    stroke-linejoin: round;
    opacity: .85;
}

.pc-pm-danger {
    color: #ff8080;
}

.theme-sunrise .pc-pm-danger {
    color: #a6424a;
}

/* Reset's question, in the tiles' place */
.pc-pm-reset {
    flex: 1;
    min-height: 0;
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    grid-template-rows: auto minmax(0, 1fr);
    gap: 6px;
}

.pc-pm-reset p {
    grid-column: 1 / -1;
    margin: 0;
    font-size: 13px;
    color: var(--pt-muted);
}

.pc-pm-reset .pc-pm-tile {
    font-size: 13px;
}

.pc-pm-foot {
    flex: none;
    display: flex;
    gap: 6px;
}

.pc-pm-foot :deep(.pt-btn-group) {
    flex: 1;
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: 6px;
}

/* Five themes, three over two, both rows full (item 103: four in a row left Sunrise alone under them) */
.pc-pm-foot :deep(.pt-btn) {
    grid-column: span 2;
    min-height: 36px;
}

.pc-pm-foot :deep(.pt-btn:nth-child(n + 4)) {
    grid-column: span 3;
}

/* Phones: each theme's key as wide as its name ("Synthwave" ran under the next). With the guitar's key
   and an Install key in the row too (item 98), they need it up to 900 px */
@media (max-width: 900px) {
    .pc-pm-foot :deep(.pt-btn-group) {
        grid-template-columns: repeat(6, auto);
    }

    .pc-pm-foot :deep(.pt-btn) {
        min-width: 0;
        padding-inline: 0;
    }
}

@media (max-width: 760px) {
    .pc-pm-foot :deep(.pt-btn) {
        font-size: 11px;
    }
}

@media (max-width: 600px) {
    .pc-pm-foot :deep(.pt-btn) {
        font-size: 10px;
    }
}

.pc-pm-install {
    flex: none;
    padding: 0 12px;
    border-radius: 10px;
    border: 1px solid color-mix(in oklab, var(--pt-btn-border), transparent 55%);
    background: var(--pt-inset);
    color: var(--pt-text);
    font: inherit;
    font-size: 12px;
}

/* Install app…: in words where there's room, and a phone with an arrow into it where there isn't */
.pc-pm-app svg {
    display: none;
}

@media (max-width: 1100px) {
    .pc-pm-app {
        display: grid;
        place-items: center;
        padding: 0 9px;
    }

    .pc-pm-app svg {
        display: block;
    }

    .pc-pm-app span {
        display: none;
    }
}

/* The guitar helper's switch: its picture, lit while it's on */
.pc-pm-guitar {
    display: grid;
    place-items: center;
    padding: 0 9px;
    font-size: 15px;
}

.pc-pm-guitar[aria-checked='true'] {
    color: var(--hw-led);
    border-color: var(--hw-led);
}

/* (narrow phones: its words in two lines, for the others' room) */
@media (max-width: 760px) {
    .pc-pm-about {
        padding: 0 6px;
        font-size: 11px;
        line-height: 1.15;
        width: 58px;
    }
}

@media (max-width: 600px) {
    .pc-pm-foot {
        gap: 4px;
    }

    .pc-pm-foot :deep(.pt-btn-group) {
        gap: 4px;
    }

    .pc-pm-app, .pc-pm-guitar {
        padding: 0 6px;
    }
}

.pc-pm-side {
    min-height: 0;
    display: flex;
    flex-direction: column;
    gap: 4px;
}

/* "Open", and once wanted its search box and Starred filter (item 78) */
.pc-pm-capbar {
    flex: none;
    display: flex;
    align-items: center;
    gap: 6px;
}

.pc-pm-find-box,
.pc-pm-find-starred {
    height: 32px;
    border-radius: 8px;
    border: 1px solid color-mix(in oklab, var(--pt-btn-border), transparent 55%);
    background: var(--pt-inset);
    color: var(--pt-text);
    font: inherit;
    font-size: 12px;
}

.pc-pm-find-box {
    flex: 1;
    min-width: 0;
    padding: 0 10px;
}

.pc-pm-find-starred {
    flex: none;
    margin-left: auto;
    padding: 0 10px;
}

/* On: lit in the LEDs' colour, as what's chosen is */
.pc-pm-find-starred[aria-pressed='true'],
.pc-find-starred[aria-pressed='true'] {
    color: var(--hw-led, #6fe3b4);
    border-color: color-mix(in oklab, var(--hw-led, #6fe3b4), transparent 45%);
}

.pc-pm-cap {
    flex: none;
    font-size: 10px;
    letter-spacing: .14em;
    text-transform: uppercase;
    color: var(--pt-muted);
}

.pc-pm-list {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    display: flex;
    flex-direction: column;
    gap: 6px;
}

.pc-pm-empty {
    margin: 0;
    font-size: 12px;
    color: var(--pt-muted);
}

.pc-pm-proj {
    flex: none;
    display: flex;
    min-height: 44px;
    border-radius: 10px;
    background: var(--pt-inset);
    border: 1px solid color-mix(in oklab, var(--pt-btn-border), transparent 60%);
}

/* The open project: an edge in the LEDs' colour */
.pc-pm-proj.cur {
    box-shadow: inset 3px 0 0 var(--hw-led, #6fe3b4);
}

.pc-pm-pname {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    justify-content: center;
    padding: 2px 10px;
    border: 0;
    background: transparent;
    color: var(--pt-text);
    font: inherit;
    text-align: left;
}

.pc-pm-pname span {
    font-size: 13px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.pc-pm-pname small {
    font-size: 10px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    color: var(--pt-muted);
}

/* A save's ☆ (item 78): ★ lit in the LEDs' colour */
.pc-pm-star {
    flex: none;
    width: 40px;
    border: 0;
    background: transparent;
    color: var(--pt-muted);
    font-size: 18px;
    line-height: 1;
}

.pc-pm-star.on,
.pc-star.on {
    color: var(--hw-led, #6fe3b4);
}

.pc-pm-del {
    flex: none;
    width: 44px;
    border: 0;
    background: transparent;
    font-size: 15px;
}

/* A save's album (item 84: AlbumPick.vue): its cover; the four to choose from in the row's place */
.pc-album {
    flex: none;
    width: 28px;
    display: flex;
    align-items: center;
}

.pc-album.wide {
    flex: 1;
    width: auto;
    min-width: 0;
}

/* The three albums (AlbumBar.vue), over the list; their height kept while they load */
.pc-albums {
    --al-h: 34px;
    flex: none;
    min-height: calc(var(--al-h) + 3px);
}

/* Where the saves live, with Back up (item 81), under the list as it scrolls; the reminder in its
   place, edged in the LEDs' colour */
.pc-pm-keep {
    flex: none;
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 11px;
    color: var(--pt-muted);
}

.pc-pm-keep span {
    flex: 1 1 0;
}

.pc-pm-keep button {
    flex: none;
    height: 32px;
    padding: 0 10px;
    border-radius: 8px;
    border: 1px solid color-mix(in oklab, var(--pt-btn-border), transparent 55%);
    background: var(--pt-inset);
    color: var(--pt-text);
    font: inherit;
    font-size: 12px;
}

.pc-pm-keep.ask {
    flex-wrap: wrap;
    padding: 6px 8px;
    border-radius: 10px;
    color: var(--pt-text);
    box-shadow: inset 0 0 0 1px color-mix(in oklab, var(--hw-led, #6fe3b4), transparent 45%);
}

.pc-pm-keep.ask span {
    flex-basis: 100%;
}

/* Small phones: the row's keys narrower, for its name */
@media (max-width: 640px) {
    .pc-pm-star,
    .pc-pm-del {
        width: 34px;
    }

    .pc-pm-pname {
        padding-inline: 7px 2px;
    }
}

/* What Open a song file added, over the list */
.pc-restored {
    margin: 0;
    padding: 8px 10px;
    border-radius: 8px;
    font-size: 12px;
    color: var(--pt-text);
    box-shadow: inset 3px 0 0 var(--hw-led, #6fe3b4);
}

.pc-open-submenu .pc-restored {
    margin: .25rem .25rem .5rem;
}

.pc-toolbar {
    --pc-text: var(--pt-text, #e9e9ef);
    --pc-panel: var(--pt-panel, #171a21);
    --pc-border: var(--pt-hairline, #2b2f3b);
    --pc-surface-1: var(--pt-surface-1, #232733);
    --pc-surface-2: var(--pt-surface-2, #1c202b);

    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: center;
    gap: .75rem;
    padding: .5rem .75rem;
    border: 1px solid var(--pc-border);
    border-radius: .75rem;
    background: var(--pc-panel);
    color: var(--pc-text);
}

.pc-left,
.pc-right {
    display: flex;
    align-items: center;
    gap: .5rem;
}

/* Whether the song is saved, and its name, from Redo on (item 115): the dot first, so it stays where it is */
.pc-center {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
    padding-left: 8px;
}

.pc-center.waiting {
    visibility: hidden;
}

.pc-center .pc-dot {
    width: 11px;
    height: 11px;
}

.pc-song {
    min-width: 0;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    font: 700 17px/1.4 var(--pt-font);
    color: var(--pc-text);
}

/* (the top bar's cord comes after it, at its shortest: TopCord.vue) */
@media (min-width: 1200px) {
    .pc-center { margin-right: 114px; }
}

.pc-song.none {
    font-weight: 500;
    font-style: italic;
    color: var(--pt-text-dim, var(--pt-muted));
}

/* File, Undo and Redo are caps (_hardware.scss) */
.pc-btn {
    padding: .35rem .65rem;
    border-radius: .5rem;
    border: 1px solid transparent;
    min-width: 82px;
}

.pc-btn:disabled {
    opacity: .6;
}

.pc-file {
    position: relative;
}

.pc-history {
    display: inline-flex;
    gap: .25rem;
}

.pc-btn.pc-icon-btn {
    min-width: 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: .35rem .45rem;
}

.pc-icon-btn svg {
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
}

/* FILE MENU: an LCD list, as Roll a song's (StylePicker.vue), larger (item 110, look A of three) */
.pc-menu {
    --lcd-bg: #0c1118;
    --lcd-ink: #cfe0ff;
    /* what's in Open's list takes the same */
    --pc-panel: var(--lcd-bg);
    --pc-text: var(--lcd-ink);
    --pc-border: color-mix(in oklab, var(--lcd-ink), transparent 72%);
    --pc-surface-1: color-mix(in oklab, var(--lcd-ink), transparent 72%);
    --pc-surface-2: color-mix(in oklab, var(--lcd-bg), var(--lcd-ink) 9%);
    position: absolute;
    top: calc(100% + 8px);
    left: 0;
    z-index: 1002;
    padding: 8px;
    border-radius: 10px;
    background: var(--lcd-bg);
    box-shadow: 0 0 0 1px hsl(var(--pt-accent) 80% 65% / .6), 0 22px 60px rgb(0 0 0 / .65);
    color: var(--lcd-ink);
}

.theme-analog .pc-menu {
    --lcd-bg: #160f05;
    --lcd-ink: #ffcf8a;
}

.theme-flat .pc-menu {
    --lcd-bg: #101214;
    --lcd-ink: #e8eaec;
}

.pc-file-menu {
    width: 290px;
}

/* The page behind it, dark, under the key that opened it; a click on it closes the menu */
.pc-dim {
    position: fixed;
    inset: 0;
    z-index: 1001;
    background: rgb(5 4 6 / .62);
}

.pc-file.open > .pc-btn {
    position: relative;
    z-index: 1002;
}

.pc-menu-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 20px;
    width: 100%;
    height: 38px;
    padding: 0 14px;
    border: none;
    border-radius: 7px;
    background: transparent;
    color: var(--lcd-ink);
    font: 700 14px var(--pt-font);
    letter-spacing: .05em;
    text-transform: uppercase;
    text-align: left;
    white-space: nowrap;
    cursor: pointer;
}

.pc-menu-row:hover:not(:disabled) {
    background: rgb(255 255 255 / .08);
}

.pc-menu-row:disabled {
    opacity: .45;
    cursor: default;
}

/* The row whose list is open beside it */
.pc-menu-row.on {
    background: color-mix(in oklab, var(--hw-led, #5dffb0), transparent 88%);
    color: var(--hw-led, #5dffb0);
}

.pc-menu-row:focus-visible {
    outline: 2px solid var(--pt-ring);
    outline-offset: -2px;
}

/* A shortcut, or the ▸ of a row with a list, at its end */
.pc-hint {
    font-size: 12.5px;
    font-weight: 500;
    letter-spacing: 0;
    text-transform: none;
    opacity: .7;
}

/* Undo and Redo, a small window's, side by side */
.pc-pair {
    display: grid;
    grid-template-columns: 1fr 1fr;
}

.pc-pair .pc-menu-row {
    justify-content: flex-start;
    gap: 10px;
    height: 44px;
}

.pc-pair svg {
    width: 18px;
    height: 18px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
}

@media (pointer: coarse) {
    .pc-keys {
        display: none;
    }
}

.pc-has-sub {
    position: relative;
}

.pc-open-submenu {
    top: -8px;
    left: calc(100% + 16px);
    width: min(clamp(420px, 42vw, 560px), var(--open-w, 100vw));
    max-height: var(--open-max, 70vh);
    overflow-y: auto;
    overscroll-behavior: contain;
}

/* (from its row up: the row is the menu's last, as a rule) */
.pc-files-submenu {
    top: auto;
    bottom: -8px;
    left: calc(100% + 16px);
    width: max-content;
}

.pc-empty {
    padding: .75rem;
    opacity: .7;
}

.pc-list {
    display: flex;
    flex-direction: column;
    gap: .25rem;
}

.pc-row {
    display: grid;
    grid-template-columns: auto 24px minmax(0, 1fr) auto;
    gap: .35rem;
    align-items: center;
    min-height: 36px;
}

.pc-row .pc-album {
    width: auto;
    align-self: stretch;
}

.pc-row .pc-album.wide {
    grid-column: 2 / -1;
}

.pc-open-submenu .pc-albums {
    --al-h: 36px;
    padding: .25rem .25rem .5rem;
}

/* The search box and Starred filter, at the list's top as it scrolls (item 78) */
.pc-find {
    position: sticky;
    top: -.25rem;
    z-index: 1;
    display: flex;
    gap: .35rem;
    margin: -.25rem -.25rem .25rem;
    padding: .5rem;
    background: var(--pc-panel);
    border-bottom: 1px solid var(--pc-border);
}

.pc-find-box,
.pc-find-starred {
    padding: .4rem .55rem;
    border-radius: .35rem;
    border: 1px solid var(--pc-surface-1);
    background: var(--pc-surface-2);
    color: var(--pc-text);
    font: inherit;
}

.pc-find-box {
    flex: 1;
    min-width: 0;
}

.pc-find-starred {
    flex: none;
    margin-left: auto;
    cursor: pointer;
}

/* Where the saves live, with Back up (item 81), at the list's foot as it scrolls */
.pc-keep {
    position: sticky;
    bottom: -.25rem;
    z-index: 1;
    display: flex;
    align-items: center;
    gap: .5rem;
    margin: .25rem -.25rem -.25rem;
    padding: .5rem .5rem .5rem .85rem;
    background: var(--pc-panel);
    border-top: 1px solid var(--pc-border);
    font-size: .85em;
    color: var(--pt-muted, #9aa0b4);
}

.pc-star {
    padding: .4rem .3rem;
    border: 0;
    background: transparent;
    color: var(--pt-muted, #9aa0b4);
    font: inherit;
    font-size: 1.1em;
    line-height: 1;
    cursor: pointer;
}

.pc-star:hover {
    color: var(--pc-text);
}

.pc-star.on:hover {
    color: var(--hw-led, #6fe3b4);
}

.pc-menu-item {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    column-gap: 1.25rem;
    align-items: center;
    width: 100%;
    text-align: left;
    padding: .5rem .6rem;
    border-radius: .35rem;
    border: none;
    background: transparent;
    color: var(--pc-text);
    cursor: pointer;
}

.pc-menu-item:hover {
    background: color-mix(in oklch, var(--pc-surface-2), white 4%);
}

.pc-title {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.pc-meta {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    opacity: .8;
    font-size: .85em;
}

.pc-del {
    padding: .4rem .5rem;
    border-radius: .35rem;
    border: 1px solid var(--pc-surface-1);
    background: var(--pc-surface-2);
    color: var(--pc-text);
    cursor: pointer;
}

.pc-del:hover {
    filter: brightness(1.06);
}

.pc-menu-divider {
    height: 1px;
    margin: 6px 0;
    background: color-mix(in oklab, var(--lcd-ink), transparent 80%);
}

.pc-menu-danger {
    width: 100%;
    text-align: left;
    padding: .55rem .6rem;
    border-radius: .35rem;
    border: 1px solid color-mix(in oklch, var(--pc-surface-1), red 25%);
    background: color-mix(in oklch, var(--pc-surface-2), red 12%);
    color: #ffd7d7;
    cursor: pointer;
}

.pc-menu-danger:hover {
    filter: brightness(1.05);
}

.pc-dot {
    flex: none;
    width: 9px;
    height: 9px;
    border-radius: 999px;
    background: #41d17d;
}

.pc-dot.unsaved {
    background: #ffd166;
}

.pc-hidden {
    display: none;
}

@media (max-width: 768px) {
    .pc-btn {
        min-width: auto;
        font-size: 11px;
    }

    .pc-btn.pc-icon-btn {
        padding: .3rem .35rem;
    }

    .pc-open-submenu {
        position: fixed;
        top: 12vh;
        left: 50%;
        transform: translateX(-50%);
        width: min(92vw, 360px);
        max-height: 70vh;
        overflow-y: auto;
        z-index: 1100;
    }

    /* No room beside the menu: the files' rows come under their own (item 110) */
    .pc-files-submenu {
        position: static;
        width: auto;
        margin: 2px 0 0 12px;
        padding: 0 0 0 6px;
        border-radius: 0;
        background: none;
        box-shadow: inset 1px 0 0 color-mix(in oklab, var(--lcd-ink), transparent 72%);
    }

    .pc-menu-item {
        grid-template-columns: minmax(0, 1fr);
        font-size: 12px;
    }

    .pc-meta {
        display: none;
    }
}

/* A small window's top bar (item 120): File, the song's name, a phone's key back to its own view, the gear, all a
   finger's size */
.small .pc-btn,
.small :deep(.sm-btn) {
    height: 38px;
    font-size: 13px;
}

.small .pc-btn.pc-icon-btn,
.small :deep(.sm-btn) {
    width: 40px;
    padding: 0;
}

/* Phone-width windows: tighter, so the name keeps room beside the gear (PR 92) */
@media (max-width: 575.98px) {
    .pc-toolbar {
        gap: .4rem;
        padding: .45rem .5rem;
    }

    .pc-left,
    .pc-right {
        gap: .3rem;
    }

    .pc-btn {
        padding: .3rem .45rem;
    }
}

/* On a touch screen the name box's text is 16 px: smaller, an iPad or iPhone zooms the page in
   when the box takes focus, and stays zoomed (item 74, note 12) */
@media (pointer: coarse) {
    .pc-name,
    .pc-pm .pc-name,
    .pc-find-box,
    .pc-pm-find-box {
        font-size: 16px;
    }
}
</style>
