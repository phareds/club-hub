// EXAMPLE TEAMS backend (open the site with ?examples). It sits in front of the real backend:
// sign-in, the Skills library and the drills library are read from the club as usual, but the teams
// are the three made-up example teams, kept only in this browser tab. Nothing here is ever saved,
// and no family, invite or real team is ever shown or changed. Only approved coaches and the
// administrator can open it; anyone else is told it's for coaches.
import { buildExamples, EXAMPLE_IDS } from "./examples.js";

const clone = (v) => JSON.parse(JSON.stringify(v));
const READ_ONLY = "This is an example team, so nothing here can be saved. To use it for your own team, open Coaches' corner, then Team Foundations templates.";
const readOnly = async () => { throw new Error(READ_ONLY); };

export function makeExamples(base) {
  let data = null, building = null, allowed = false, realName = "";
  let view = { as: "coach", team: "ex-u10" };
  // Built once, from the club's own Skills library videos (read-only).
  const ensure = () => (data ? Promise.resolve(data) : (building ||= (async () => {
    let videos = [];
    try { videos = await base.listVideos(); } catch { videos = []; }
    data = buildExamples(videos);
    return data;
  })()));
  const known = (id) => EXAMPLE_IDS.includes(id);

  const B = {
    isExamples: true,
    isPreview: !!base.isPreview,
    // Sign-in and the preview's pretend people go to the real backend.
    onAuth: base.onAuth, signIn: base.signIn, signOut: base.signOut, getSetup: base.getSetup, idToken: base.idToken,
    cleanLineup: base.cleanLineup, cleanHome: base.cleanHome,
    exampleView: () => ({ ...view }),
    examplesAllowed: () => allowed,
    setExampleView(as, team) {
      view = { as: as === "parent" ? "parent" : "coach", team: known(team) ? team : view.team };
    },
    async getProfile(uid) {
      const real = await base.getProfile(uid);
      allowed = !!real && real.status === "approved" && (real.role === "coach" || real.role === "admin");
      realName = real?.name || "";
      if (!allowed) return real;
      return view.as === "parent"
        ? { uid, role: "parent", status: "approved", teamId: view.team }
        : { uid, role: "coach", status: "approved", teamId: view.team, teamIds: [...EXAMPLE_IDS], name: realName || "Coach" };
    },
    async listTeams() { const d = await ensure(); return clone(d.teams); },
    async listCoaches() {
      return [{ uid: "ex-coach", role: "coach", status: "approved", teamId: "ex-u10", teamIds: [...EXAMPLE_IDS], name: "Coach Example" }];
    },
    async getPlan(teamId) { const d = await ensure(); return d.plans[teamId] ? clone(d.plans[teamId]) : null; },
    async getLineup(teamId) { const d = await ensure(); return base.cleanLineup ? base.cleanLineup(clone(d.lineups[teamId] || [])) : clone(d.lineups[teamId] || []); },
    async listWeeks(teamId) { const d = await ensure(); return clone(d.weeks[teamId] || []); },
    async listHome(teamId) { const d = await ensure(); return clone(d.homes[teamId] || []); },
    // No real families or invites are ever shown here.
    listWaitingParents: async () => [], listInvites: async () => [], listUsers: async () => [],
    getAiConfig: async () => null, // Club AI stays off, so example teams never use the club's AI allowance
    getMyRatings: async () => ({}),
    // The club's libraries are read as they are, but can't be changed from here.
    listVideos: (...a) => base.listVideos(...a),
    listLibrary: (...a) => base.listLibrary(...a),
    previewPlaylist: base.previewPlaylist,
    // The club's own switches decide which optional parts show. The example teams have made-up matches.
    // Example mode shows the made-up matches and celebrations whatever the club's switch says. The noticeboard never shows here.
    getFeatures: async () => ({ noticeboard: false, matches: true, ladder: true, socialLinks: false, celebrate: true }),
    async listCheers(teamId) { const d = await ensure(); return clone(d.cheers[teamId] || []); },
    async listEvents(teamId) { const d = await ensure(); return clone(d.events[teamId] || []); },
    listLadders: async () => [],
    async listMatches(teamId) { const d = await ensure(); return clone(d.matches[teamId] || []); },
    listBoard: async () => [],
    listMyFlags: async () => [], listFlags: async () => [], listHiddenVideos: async () => [],
  };
  if (base.isPreview) Object.assign(B, { PREVIEW_PEOPLE: base.PREVIEW_PEOPLE, previewSwitch: base.previewSwitch, previewReset: base.previewReset });
  // Every write is refused. None of them reaches the real backend.
  for (const k of ["savePlan", "saveWeek", "saveVideo", "saveLineup", "saveLibraryItem", "saveHome", "saveAiConfig", "removeInvite", "rejectParent",
    "approveParent", "addInvite", "deleteProfile", "changeTeam", "setTeamRetired", "deleteWeek", "deleteVideo", "deleteTeam", "deleteLibraryItem",
    "deleteHome", "createTeam", "createProfile", "copyTeam", "claimAdmin", "rateVideo", "updateProfile",
    "saveFeatures", "saveLadder", "deleteLadder", "saveMatch", "deleteMatch", "saveCheer", "deleteCheer", "saveEvent", "deleteEvent", "saveBoardPost", "pinBoardPost", "deleteBoardPost", "addBoardReply", "deleteBoardReply",
    "flagVideo", "hideVideo", "reinstateVideo", "removeVideo", "clearFlags"]) B[k] = readOnly;
  return B;
}
