import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html, nothing } from "@lightstart/light/html";
import sessions from "../controllers/sessions.js";
import {
  START_AGENTS,
  agentName,
  computerLimits,
  computerMeta,
  computerName,
  folderChoices,
  formatAge,
  formatSync,
  groupSessions,
  isAssistantSession,
  isEnded,
  listSubtitle,
  projectOf,
  recordOf,
  rowStateLabel,
  sessionRoute,
  sessionRouteKey,
  sessionTitle,
  startAgentName,
  stateKey,
  stringOf,
} from "../lib/sessions.js";

/** @import { Computer, LimitPart, SessionSummary } from "../lib/sessions.js" */

class LightcodeSessions extends View.props({
  selected: T.string({ defaultValue: "" }),
}) {
  _loading() {
    return html`<div class="lc-sklist" aria-hidden="true">
      ${[0, 1].map(
        () => html`<div class="lc-skhead"><lc-skeleton width="120px" height="12px" .animated=${false}></lc-skeleton></div>
          ${[0, 1].map(
            () => html`<div class="lc-skrow">
              <div class="lc-skcol">
                <lc-skeleton width="60%" height="12px" .animated=${false}></lc-skeleton>
                <lc-skeleton width="40%" height="12px" .animated=${false}></lc-skeleton>
              </div>
            </div>`,
          )}`,
      )}
    </div>`;
  }

  _empty() {
    return html`<lc-empty-state class="lc-empty" icon="terminal" title="No computer paired yet" description="Pair your Linux PC or Mac with carlOS’s AI host to see its lightcode sessions here.">
      <lc-button primary class="lc-primarybtn" @click=${() => void sessions.openSettings()}>Pair a computer</lc-button>
      <p class="lc-efoot">Opens Settings › AI › Pair a computer.</p>
    </lc-empty-state>`;
  }

  _grant() {
    return html`<lc-empty-state class="lc-empty" icon="info" title="Lightcode needs to see your paired computers' sessions" description="carlOS hasn’t granted Lightcode access to your computers’ sessions yet. Ask again to see its prompt.">
      <lc-button primary class="lc-primarybtn" @click=${() => void sessions.refresh(true)}>Ask again</lc-button>
      <p class="lc-efoot">Opens carlOS’s permission prompt for this app.</p>
    </lc-empty-state>`;
  }

  _error() {
    return html`<lc-empty-state class="lc-empty" icon="info" title="The AI host isn’t answering" description="carlOS’s AI host stopped answering, so lightcode can’t list your computers or their sessions. Check that it is running, then try again.">
      <div class="lc-eacts">
        <lc-button primary @click=${() => void sessions.refresh(true)}>Try again</lc-button>
        <lc-button @click=${() => void sessions.openSettings()}>Settings › AI</lc-button>
      </div>
    </lc-empty-state>`;
  }

  _emptySessions() {
    return html`<lc-empty-state class="lc-empty" icon="terminal" title="No sessions open" description="Open a lightcode session on a paired computer and it will appear here."></lc-empty-state>`;
  }

  /** @param {LimitPart[]} parts */
  _limitParts(parts) {
    return parts.map(
      (part, index) =>
        html`${index > 0 ? html`<span class="lc-limitsep"> · </span>` : nothing}<span class=${"lc-limit" + (part.tone.length > 0 ? " " + part.tone : "")}>${part.text}</span>`,
    );
  }

  /** @param {Computer} computer */
  _groupHead(computer) {
    const meta = computerMeta(computer);
    const limits = computerLimits(computer.limits ?? []);
    return html`<div class=${"lc-comphead" + (computer.online ? "" : " off")} data-computer=${computer.id}>
      <span class="lc-compname">${computerName(computer)}</span>
      <span class="lc-compends">
        ${limits.length > 0
          ? html`<span class="lc-complimits">${limits.map(
              (entry, index) =>
                html`${index > 0 ? html`<span class="lc-limitsep"> · </span>` : nothing}<span class="lc-limitagent">${entry.agent}</span> ${this._limitParts(entry.parts)}`,
            )}</span>`
          : nothing}
        ${meta.length > 0 ? html`<span class="lc-compmeta">${meta}</span>` : nothing}
        <lc-button class="lc-newbtn" flat @click=${() => sessions.openStart(computer.id)}>New session</lc-button>
      </span>
    </div>`;
  }

  /** @param {SessionSummary} session @param {Computer} computer */
  _row(session, computer) {
    const request = sessions.requestFor(session);
    const key = stateKey(session, request);
    const offline = computer !== null && !computer.online;
    const routeKey = sessionRouteKey(session);
    const selected = this.selected === session.computer + "/" + routeKey;
    const age = formatAge(session.updatedMs || session.endedMs || session.startedMs);
    const meta = [projectOf(session), agentName(session.agent)].filter((part) => part.length > 0).join(" · ");
    const title = isAssistantSession(session) ? "Assistant" : sessionTitle(session);
    return html`<div class=${"lc-srow" + (key === "waiting" ? " waiting" : "") + (selected ? " sel" : "") + (offline ? " off" : "")}>
      <lc-list-row class="lc-listrow" href=${sessionRoute(session.computer, routeKey)} flat ?selected=${selected} data-key=${session.key}>
        <span slot="label" class="lc-rbody">
          <span class="lc-rtop">
            <span class="lc-rtitle">${title}</span>
            <span class="lc-age">${age}</span>
          </span>
          <span class="lc-rbody2">
            <span class="lc-rmeta">${meta}</span>
            ${key === "waiting" || key === "working"
              ? html`<span class=${"lc-state " + key}>${key === "waiting" ? html`<span class="lc-wdot"></span>` : nothing}${rowStateLabel(session, request)}</span>`
              : nothing}
          </span>
        </span>
      </lc-list-row>
    </div>`;
  }

  /** @param {Computer} computer */
  _assistantRow(computer) {
    const live = sessions.sessions.value.find(
      (session) => session.computer === computer.id && isAssistantSession(session) && !isEnded(session),
    );
    if (live !== undefined)
      return html`<div class="lc-arow">${this._row(live, computer)}</div>`;
    const offline = !computer.online;
    const busy = sessions.starting.value;
    return html`<div class=${"lc-arow lc-assistant" + (offline ? " off" : "")}>
      <lc-button class="lc-startassistant" flat ?disabled=${offline || busy} @click=${() => void sessions.startAssistant(computer.id)}>
        <span class="lc-abody">
          <span class="lc-rtop"><span class="lc-rtitle">Start the assistant</span></span>
          <span class="lc-rbody2"><span class="lc-rmeta">${offline ? "Out of reach" : "lightcode’s assistant on " + computerName(computer)}</span></span>
        </span>
      </lc-button>
    </div>`;
  }

  /** @param {import("../lib/sessions.js").SessionSummary[]} sessionsList @param {Computer} computer */
  _groupRows(sessionsList, computer) {
    const ordinary = sessionsList.filter((session) => !isAssistantSession(session));
    const live = ordinary.filter((session) => !isEnded(session));
    const ended = ordinary.filter((session) => isEnded(session));
    const open = sessions.isEarlierOpen(computer.id);
    return html`${this._assistantRow(computer)}${live.map((session) => this._row(session, computer))}
      ${ended.length > 0
        ? html`<div class="lc-earlierwrap">
            <lc-button
              class="lc-earlier"
              flat
              aria-expanded=${open ? "true" : "false"}
              @click=${() => sessions.toggleEarlier(computer.id)}
            >
              <span>Earlier · ${ended.length}</span>
              <lc-icon name=${open ? "chevron-down" : "chevron-right"} size="15"></lc-icon>
            </lc-button>
            ${open ? ended.map((session) => this._row(session, computer)) : nothing}
          </div>`
        : nothing}`;
  }

  /** @param {{ path: string, name: string }} choice @param {string} computerId @param {boolean} saved */
  _folderChoice(choice, computerId, saved) {
    const selected = sessions.startFolder.value.trim() === choice.path;
    return html`<div class="lc-folderrow" data-folder=${choice.path}>
      <lc-button
        class=${"lc-folderchoice" + (selected ? " sel" : "")}
        flat
        ?disabled=${saved && sessions.editingFolders.value}
        @click=${() => sessions.setStartFolder(choice.path)}
      >
        <lc-icon name="folder" size="15"></lc-icon>
        <span class="lc-foldertext">
          <span class="lc-foldername">${choice.name}</span>
          <span class="lc-folderpath">${choice.path}</span>
        </span>
      </lc-button>
      ${saved && sessions.editingFolders.value
        ? html`<lc-button
            class="lc-folderremove"
            flat
            aria-label=${"Remove " + choice.name}
            @click=${() => sessions.removeFolder(computerId, choice.path)}
          ><lc-icon name="trash-2" size="15"></lc-icon></lc-button>`
        : nothing}
    </div>`;
  }

  _startSheet() {
    const computerId = sessions.startComputer.value;
    if (computerId.length === 0) return nothing;
    const computer = sessions.findComputer(computerId);
    const compact = sessions.compact.value;
    const choices = folderChoices(sessions.savedFolders.value, sessions.sessions.value, computerId);
    const folder = sessions.startFolder.value.trim();
    const saved = folder.length > 0 && sessions.isFolderSaved(computerId, folder);
    const starting = sessions.starting.value;
    const where = computer === null ? computerId : computer.name;
    const startDisabled = starting || folder.length === 0;
    /** @param {Event} event */
    const folderInput = (event) => {
      const detail = recordOf(/** @type {CustomEvent<{ value: string }>} */ (/** @type {unknown} */ (event)).detail);
      sessions.setStartFolder(detail !== null ? stringOf(detail["value"]) : "");
    };
    /** @param {Event} event */
    const promptInput = (event) => {
      const detail = recordOf(/** @type {CustomEvent<{ value: string }>} */ (/** @type {unknown} */ (event)).detail);
      sessions.setStartPrompt(detail !== null ? stringOf(detail["value"]) : "");
    };
    return html`<carlos-sheet class="lc-startpanel" ?open=${true} ?grip=${compact} @close=${() => sessions.closeStart()}>
      <div class="lc-waitsheet lc-startsheet" role="dialog" aria-label="New session">
        <div class="lc-skind"><lc-icon name="terminal" size="14"></lc-icon><span>New session · ${where}</span></div>
        <div class="lc-stitle">New session</div>
        <div class="lc-slabel">Folder</div>
        ${choices.saved.length > 0
          ? html`<div class="lc-foldergroup">
              <div class="lc-folderhead">
                <span>Saved folders</span>
                <lc-button class="lc-folderedit" flat @click=${() => { sessions.editingFolders.value = !sessions.editingFolders.value; }}>
                  ${sessions.editingFolders.value ? "Done" : "Edit"}
                </lc-button>
              </div>
              ${choices.saved.map((choice) => this._folderChoice(choice, computerId, true))}
            </div>`
          : nothing}
        ${choices.recent.length > 0
          ? html`<div class="lc-foldergroup">
              <div class="lc-folderhead"><span>Recent folders</span></div>
              ${choices.recent.map((choice) => this._folderChoice(choice, computerId, false))}
            </div>`
          : nothing}
        <lc-input
          class="lc-startinput"
          placeholder="/home/you/project"
          ariaLabel="Folder path"
          .value=${sessions.startFolder.value}
          ?disabled=${starting}
          @input=${folderInput}
        ></lc-input>
        <div class="lc-savefolderrow">
          <lc-button
            class="lc-savefolderbtn"
            flat
            ?disabled=${folder.length === 0 || saved || starting}
            @click=${() => sessions.saveFolder(computerId, folder)}
          >${saved ? "Folder saved" : "Save this folder"}</lc-button>
        </div>
        <div class="lc-slabel">Agent</div>
        <lc-radio-group
          class="lc-agentopts"
          name="start-agent"
          .value=${sessions.startAgent.value}
          ?disabled=${starting}
          @change=${(event) => {
            const detail = recordOf(/** @type {CustomEvent<{ value: string }>} */ (/** @type {unknown} */ (event)).detail);
            const value = detail !== null ? stringOf(detail["value"]) : "";
            if (value.length > 0) sessions.setStartAgent(value);
          }}
        >
          ${START_AGENTS.map(
            (agent) => html`<lc-radio value=${agent} label=${startAgentName(agent)} ?checked=${sessions.startAgent.value === agent} ?disabled=${starting}></lc-radio>`,
          )}
        </lc-radio-group>
        <div class="lc-slabel">First message</div>
        <lc-textarea
          class="lc-startprompt"
          rows="2"
          resize="none"
          placeholder="What should the agent do?"
          aria-label="First message"
          .value=${sessions.startPrompt.value}
          ?disabled=${starting}
          @input=${promptInput}
        ></lc-textarea>
        ${sessions.startError.value.length > 0 ? html`<div class="lc-waitnote error">${sessions.startError.value}</div>` : nothing}
        <div class="lc-sacts">
          <lc-button
            primary
            class="lc-startgo"
            size=${compact ? "lg" : "md"}
            ?disabled=${startDisabled}
            @click=${() => void sessions.startSession()}
          >${starting ? "Starting…" : "Start"}</lc-button>
          <lc-button class="lc-startcancel" size=${compact ? "lg" : "md"} ?disabled=${starting} @click=${() => sessions.closeStart()}>Cancel</lc-button>
        </div>
      </div>
    </carlos-sheet>`;
  }

  _body() {
    const status = sessions.status.value;
    if (status === "loading") return this._loading();
    if (status === "empty") return this._empty();
    if (status === "grant") return this._grant();
    if (status === "error") return this._error();
    const computers = sessions.computers.value;
    const allSessions = sessions.sessions.value;
    const requests = sessions.requests.value;
    if (allSessions.length === 0 && computers.length > 0) return this._emptySessions();
    const groups = groupSessions(computers, allSessions, requests);
    return groups.map(
      (group) => html`${this._groupHead(group.computer)}${this._groupRows(group.sessions, group.computer)}`,
    );
  }

  render() {
    const compact = sessions.compact.value;
    const subtitle = listSubtitle({
      computers: sessions.computers.value,
      sessions: sessions.sessions.value,
      requests: sessions.requests.value,
      status: sessions.status.value,
    });
    const sync = formatSync(sessions.generatedMs.value);
    if (!compact)
      return html`<div class="lc-dlhead">
        <div class="lc-dltitle">sessions</div>
        ${subtitle.length > 0 ? html`<div class="lc-dlsub">${subtitle}</div>` : nothing}
      </div>
      <div class="lc-list">${this._body()}</div>
      ${this._startSheet()}`;
    return html`<header class="lc-lhead">
        <div class="lc-approw"><span class="lc-appname">lightcode</span><span class="lc-sync">${sync}</span></div>
        <h1 class="lc-h1">sessions</h1>
        ${subtitle.length > 0 ? html`<div class="lc-sub">${subtitle}</div>` : nothing}
      </header>
      <div class="lc-list">${this._body()}</div>
      ${this._startSheet()}`;
  }
}

View.register("lightcode-sessions", LightcodeSessions);
