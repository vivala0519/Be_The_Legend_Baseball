"use client";
import {useEffect,useRef,useState,type ReactNode} from "react";
import {ArrowLeft,ArrowRight,ArrowLeftRight,BarChart3,BookOpen,CalendarDays,Check,CheckCircle2,ChevronRight,CircleDot,Download,Heart,House,Play,Plus,Settings2,Shield,Star,Target,TrendingUp,Trophy,Upload} from "lucide-react";
import {LEAGUES,getLeague,getTeam,teamsForLeague,type LeagueId} from "@/lib/leagues";
import {AMATEUR_COUNTRIES,getAmateurAffiliation} from "@/lib/amateur";
import {COLLEGE_SEASONS,getCareerAffiliation} from "@/lib/amateur-college";
import {createCareer,simulateSeason,advancePostseason,hasPendingPostseason,advanceOffseason,getPendingInternationalAmateurSigning,declineInternationalAmateurOffers,retireCareer,getOverall,getCareerPeakOverall,careerTotals,validateCareer,normalizeBatterPosition,getPositionLabel,statsRates,getTransferEligibility,getTransferOfferKind,getProfessionalOffseasonOffers,canRequestTrade,requestTrade,confirmTrade,ATTRIBUTE_LABELS,BATTER_ATTRIBUTES,PITCHER_ATTRIBUTES} from "@/lib/game";
import type {AmateurSeasonResult,Career,CreateCareerInput,Offer,PlayerRole,ProfessionalCareer,SeasonResult,TradeResult} from "@/lib/game-types";
import {AmateurMark,BrandBall,TeamMark,Avatar,Modal,StatTile,Empty,money,decimal,getPlayerHandLabel} from "@/components/game-ui";
import Creator from "@/components/creator";
import {DraftResultView} from "@/components/draft-result";
import {InternationalAmateurOffers} from "@/components/international-amateur-offers";
import {SeasonResultView,SeasonDetail} from "@/components/season-results";
import {ArchivedCareerDetails} from "@/components/archived-career-details";
import {HelpDialog} from "@/components/help-dialog";
import {PositionRankingView} from "@/components/position-ranking";
import {LanguagePicker} from "@/components/language-picker";
import {useLanguage} from "@/components/language-provider";
import {TrophyCabinet} from "@/components/trophy-cabinet";
import {readArchivedCareer,readArchivedCareerPeakOveralls,saveArchivedCareer} from "@/lib/career-archive";
import {getCabinetAwards} from "@/lib/regular-season-title";
import {affiliationName as formatAffiliationName} from "@/lib/i18n";

const STYLE_LABELS:Record<string,string>={contact:"정교한 컨택형",power:"한 방의 거포형",speed:"주루형 올라운더",velocity:"강속구형",control:"제구형",breaking:"변화구형"};
const SAVE_KEY="bench-to-hall-career-v1",ARCHIVE_KEY="bench-to-hall-archive-v1";
const ARCHIVE_LIMIT=40;
const NAV=[{id:"home",label:"홈",icon:House},{id:"season",label:"시즌",icon:CalendarDays},{id:"records",label:"기록",icon:BarChart3}] as const;
const CAREER_JOURNEY_STAGES = [
  { label: "벤치", caption: "벤치 끝자리에서", imageAlt: "남색 모자를 쓴 타자가 더그아웃 벤치에 앉아 있는 모습" },
  { label: "데뷔", caption: "꿈에 그리던 프로 데뷔", imageAlt: "남색 모자를 쓴 타자가 프로 데뷔를 위해 그라운드에 들어서는 모습" },
  { label: "첫 안타", caption: "첫 안타의 순간", imageAlt: "남색 모자를 쓴 타자가 첫 안타를 치는 모습" },
  { label: "우승", caption: "우승의 기쁨을 함께", imageAlt: "남색 모자를 쓴 타자가 우승 트로피를 들어 올리는 모습" },
  { label: "명예의 전당", caption: "명예의 전당에 남을 이름", imageAlt: "남색 모자를 쓴 타자가 명예의 전당에 헌액된 모습" },
] as const;
type Tab=typeof NAV[number]["id"]|"hall"|"ranking";
type Legacy={id:string;name:string;avatar:number;position:string;start:number;end:number;seasons:number;games:number;peakOverall?:number;score:number;hall:boolean};
type ArchiveSelection={summary:Legacy;career?:Career;loading:boolean;error?:string};
type PlayedSeason=SeasonResult|AmateurSeasonResult;
const PLANS=[{id:"balanced",name:"균형 잡힌 시즌",text:"출전과 회복의 균형",icon:Shield},{id:"aggressive",name:"한계에 도전",text:"더 많은 기회, 높은 피로",icon:TrendingUp},{id:"rest",name:"몸부터 탄탄하게",text:"회복과 컨디션에 집중",icon:Heart}] as const;

function readArchives(): Legacy[] {
 const entries:unknown=JSON.parse(localStorage.getItem(ARCHIVE_KEY)??"[]");
 return Array.isArray(entries)
   ? entries.filter((entry):entry is Legacy=>!!entry&&typeof entry.id==="string"&&typeof entry.name==="string"&&Number.isFinite(entry.score))
     .slice(0,ARCHIVE_LIMIT).map(entry=>{
       const position=typeof entry.position==="string"?normalizeBatterPosition(entry.position):"";
       const peak=entry.peakOverall;
       const peakOverall=peak===undefined||(Number.isInteger(peak)&&peak>=1&&peak<=99)?peak:undefined;
       return position===entry.position&&peakOverall===peak?entry:{...entry,position,peakOverall};
     })
   : [];
}

function storeArchivePeakOveralls(peaks: ReadonlyMap<string, number>): Legacy[] | undefined {
 if(peaks.size===0)return;
 try {
   const previous=readArchives();
   const next=previous.map(entry=>{
     const peak=peaks.get(entry.id);
     return peak!==undefined&&peak>(entry.peakOverall??0)?{...entry,peakOverall:peak}:entry;
   });
   if(next.every((entry,index)=>entry===previous[index]))return;
   localStorage.setItem(ARCHIVE_KEY,JSON.stringify(next));
   return next;
 }catch{
   return undefined;
 }
}

const ARCHIVE_SAVE_ERROR="커리어 기록을 보관하지 못했어요. 저장 설정에서 파일로 저장해 주세요.";

function getArchiveSummary(c:Career): Legacy {
 return {
   id:c.id,name:c.player.name,avatar:c.player.avatar,position:c.player.position,
   start:c.amateur?.history[0]?.year??c.history[0]?.year??c.year,
   end:c.history.at(-1)?.year??c.amateur?.history.at(-1)?.year??c.year,
   seasons:c.teamId===null?c.amateur.history.length:c.history.length,
   games:c.teamId===null?c.amateur.history.reduce((games,season)=>games+season.stats.g,0):careerTotals(c).g,
   peakOverall:getCareerPeakOverall(c),
   score:c.hallScore,hall:!!c.retirement?.hallOfFame,
 };
}

async function saveCareerArchive(c:Career, entry=getArchiveSummary(c)): Promise<Legacy[]> {
 try {
   await saveArchivedCareer(c);
   const next=[entry,...readArchives().filter(previous=>previous.id!==c.id)].slice(0,ARCHIVE_LIMIT);
   localStorage.setItem(ARCHIVE_KEY,JSON.stringify(next));
   return next;
 }catch{
   throw new Error(ARCHIVE_SAVE_ERROR);
 }
}

function RecordsTable({title,role,seasons,onDetail,filter}: {title:string;role:PlayerRole;seasons:PlayedSeason[];onDetail:(season:PlayedSeason)=>void;filter?:ReactNode}) {
 const {t,language}=useLanguage();
 const batter=role==="batter";
 return <section className="panel record-panel">
   <div className="section-heading"><h2>{title}</h2>{filter}</div>
   <div className="table-scroll">
     <table>
       <thead><tr>
         <th>{t("시즌")}</th><th>{t("소속")}</th><th>{t("리그")}</th><th>{t("경기")}</th>
         {batter?<><th>{t("타율")}</th><th>{t("안타")}</th><th>{t("홈런")}</th><th>{t("타점")}</th><th>OPS</th></>:<><th>{t("이닝")}</th><th>{t("승")}</th><th>{t("패")}</th><th>{t("세이브")}</th><th>{t("홀드")}</th><th>ERA</th><th>{t("삼진")}</th></>}
         <th>OVR</th>
       </tr></thead>
       <tbody>{seasons.map(season=>{
         const rates=statsRates(season.stats);
         const amateur="affiliationId" in season;
         const affiliation=amateur?getCareerAffiliation(season.affiliationId):undefined;
         return <tr key={season.year} tabIndex={0} onClick={()=>onDetail(season)} onKeyDown={event=>{
           if(event.key==="Enter"||event.key===" "){event.preventDefault();onDetail(season);}
         }} aria-label={t(amateur?"{year} 아마추어 시즌 상세 기록":"{year} 시즌 상세 기록",{year:season.year})}>
           <td><strong>{season.year}</strong><small>{t("{age}세",{age:season.age})}</small></td>
           <td><span className="table-team">{amateur
             ? <><AmateurMark id={season.affiliationId}/>{affiliation&&formatAffiliationName(affiliation,language)}</>
             : <><TeamMark id={season.teamId}/>{t(getTeam(season.teamId).shortName)}</>}</span></td>
           <td><span className="table-league">{amateur?(affiliation?.kind==="college"?t("대학"):t("아마추어")):season.leagueId}</span></td>
           <td>{season.stats.g}</td>
           {batter?<><td className="table-highlight">{decimal(rates.avg)}</td><td>{season.stats.h}</td><td>{season.stats.hr}</td><td>{season.stats.rbi}</td><td>{decimal(rates.ops)}</td></>
             : <><td>{rates.innings}</td><td>{season.stats.w}</td><td>{season.stats.l}</td><td>{season.stats.sv}</td><td>{season.stats.hld??0}</td><td className="table-highlight">{rates.era.toFixed(2)}</td><td>{season.stats.so}</td></>}
           <td><strong>{season.overallAfter}</strong></td>
         </tr>;
       })}</tbody>
     </table>
   </div>
   <p className="table-note">{t("시즌을 누르면 경기 기록과 상세 성적을 볼 수 있어요.")}</p>
 </section>;
}

function ProfessionalOffseason({career,offers,selectedId,onSelect,onContinue,onRequestTrade,onRetire}:{
  career:ProfessionalCareer;
  offers:Offer[];
  selectedId?:string;
  onSelect:(id:string)=>void;
  onContinue:()=>void;
  onRequestTrade:()=>void;
  onRetire:()=>void;
}){
 const {t,language}=useLanguage();
 if(offers.length===0)return <section className="panel offer-section" aria-labelledby="no-offers-title">
   <div className="section-heading">
     <h2 id="no-offers-title">{t("다음 시즌 계약 제안이 없어요")}</h2>
     <Trophy size={25} aria-hidden="true"/>
   </div>
   <p className="muted">{t("{age}세 시즌을 끝으로 선수 생활을 마무리할 수 있어요.",{age:career.player.age})}</p>
   <div className="offer-actions"><button type="button" className="button primary" onClick={onRetire}>{t("은퇴하기")}</button></div>
 </section>;
 const {serviceSeasons,faSeasonsRequired,postingSeasonsRequired,canUseFA,canUseDomesticFA,canUsePosting}=getTransferEligibility(career);
 const isMlb=career.leagueId==="MLB";
 const faRemaining=Math.max(0,faSeasonsRequired-serviceSeasons);
 const postingRemaining=Math.max(0,postingSeasonsRequired-serviceSeasons);
 const faStatus=isMlb
   ? canUseDomesticFA?"계약 만료 · 협상 가능":"계약 종료 후 가능"
   : canUseFA?"협상 가능":faRemaining>0?t("{count}시즌 남음",{count:faRemaining}):"현재 계약 종료 후 가능";
 const hasKboReturnOffer=offers.some(offer=>getTransferOfferKind(career,offer)==="return");
 const hasPostingOffer=offers.some(offer=>getTransferOfferKind(career,offer)==="posting");
 const postingStatus=hasPostingOffer?"제안 도착":canUseFA?"FA로 해외 협상 가능":
   canUsePosting?"자격 충족 · 이번 시즌 제안 없음":t("{count}시즌 남음",{count:postingRemaining});
 const hasOtherOffers=offers.length>1;
 const selected=offers.find(offer=>offer.id===selectedId);
 const staying=selected?.teamId===career.teamId;
 const continueLabel=staying
   ? career.contractYears>0?"계약 유지하고 다음 시즌으로":"재계약하고 다음 시즌으로"
   : "계약하고 다음 시즌으로";
 return <section className="panel offer-section">
   <div className="section-heading">
     <div><h2>{hasOtherOffers?t("다음 시즌 구단 선택"):t("다음 시즌 계약")}</h2></div>
     <ArrowLeftRight size={25}/>
   </div>
   <dl className="transfer-eligibility">
     <div><dt>{t("{league} 활동 경력",{league:career.leagueId})}</dt><dd>{t("{count}시즌",{count:serviceSeasons})}</dd></div>
     <div><dt>{isMlb?t("MLB 구단 협상"):t("FA · {count}시즌",{count:faSeasonsRequired})}</dt><dd>{t(faStatus)}</dd></div>
     <div><dt>{hasKboReturnOffer?t("KBO 복귀"):t("포스팅 · {count}시즌",{count:postingSeasonsRequired})}</dt><dd>{hasKboReturnOffer?t("제안 도착"):t(postingStatus)}</dd></div>
   </dl>
   <div className="offers-grid">
     {offers.map(offer=>{
       const kind=getTransferOfferKind(career,offer);
       const label=kind==="stay"?(career.contractYears>0?"현재 계약 유지":"현재 구단 재계약"):
         kind==="return"?"KBO 복귀":kind==="posting"?"포스팅":offer.leagueId===career.leagueId?"FA":"해외 FA";
       return <button type="button" key={offer.id} className={`offer-card ${selectedId===offer.id?"selected":""}`} aria-pressed={selectedId===offer.id} onClick={()=>onSelect(offer.id)}>
         <div className="offer-card-top"><span className="league-tag">{offer.leagueId}</span><span className="radio-circle">{selectedId===offer.id&&<span/>}</span></div>
         <TeamMark id={offer.teamId} large/><h3>{t(getTeam(offer.teamId).name)}</h3><p>{t(offer.role)}</p>
         <strong className="offer-salary">{money(offer.salary,language)}<small> / {t("{count}년",{count:offer.years})}</small></strong>
         <p className="offer-description">{t(offer.description)}</p>
         <span className="current-pill">{t(label)}</span>
       </button>;
     })}
   </div>
   <div className="offer-actions">
     {career.tradeRequestRejected&&<p role="status">{t("소속 구단이 트레이드 요청을 거부했어요.")}</p>}
     <button type="button" className="button primary" onClick={onContinue}>{t(continueLabel)} <ArrowRight size={18}/></button>
     {canRequestTrade(career)&&<div className="trade-request-action">
       <button type="button" className="button secondary" onClick={onRequestTrade} aria-describedby="trade-request-detail">
         <ArrowLeftRight size={17}/> {t("트레이드 요청하기")}
       </button>
       <p id="trade-request-detail">{t("승인되면 같은 리그의 다른 구단으로 이적해요.")}</p>
     </div>}
   </div>
 </section>;
}

export default function GameApp(){
 const {t,language}=useLanguage();
 const [tab,setTab]=useState<Tab>("home"),[career,setCareer]=useState<Career|null>(null),[archives,setArchives]=useState<Legacy[]>([]),[loaded,setLoaded]=useState(false);
 const [archiveSelection,setArchiveSelection]=useState<ArchiveSelection|null>(null);
 const replacingCareer=useRef(false);
 const [creator,setCreator]=useState(false),[initialLeague,setInitialLeague]=useState<LeagueId>("KBO"),[guide,setGuide]=useState(false),[settings,setSettings]=useState(false),[explore,setExplore]=useState<LeagueId|null>(null);
 const [toast,setToast]=useState(""),[saving,setSaving]=useState(true),[busy,setBusy]=useState(false),[progress,setProgress]=useState(0),[offerId,setOfferId]=useState(""),[detail,setDetail]=useState<{season:PlayedSeason;initialView?:"postseason"}|null>(null),[recordLeague,setRecordLeague]=useState("all"),[retiring,setRetiring]=useState(false);
 const [journey,setJourney]=useState(0);
 const [review,setReview]=useState<"pending"|"drafting"|"revealed">("pending");
 const [revealedTrade,setRevealedTrade]=useState<TradeResult>();
 const drafting=review==="drafting";
 const reviewed=review==="revealed";
 const pendingTrade=career?.teamId?career.pendingTrade:undefined;
 const tradeResultVisible=!!pendingTrade&&pendingTrade===revealedTrade;
 const journeyStage=CAREER_JOURNEY_STAGES[journey];
 const importRef=useRef<HTMLInputElement>(null),timers=useRef<ReturnType<typeof setTimeout>[]>([]);
 useEffect(()=>{
   let mounted=true;
   let activeCareer:Career|undefined;
   const scheduledTimers=timers.current;

   function syncArchives(){
     try{
       const entries=readArchives();
       setArchives(entries);
       const missing=entries.filter(entry=>entry.peakOverall===undefined).map(entry=>entry.id);
       if(missing.length===0)return;

       void readArchivedCareerPeakOveralls(missing).catch(()=>new Map<string,number>()).then(peaks=>{
         if(!mounted)return;
         if(activeCareer&&missing.includes(activeCareer.id)&&!peaks.has(activeCareer.id)){
           peaks.set(activeCareer.id,getCareerPeakOverall(activeCareer));
         }
         const updated=storeArchivePeakOveralls(peaks);
         if(updated)setArchives(updated);
       });
     }
     catch{setToast("브라우저 보관함을 읽지 못했어요.")}
   }
   function onStorage(event:StorageEvent){
     if(event.storageArea===localStorage&&(event.key===ARCHIVE_KEY||event.key===null))syncArchives();
   }

   window.addEventListener("storage",onStorage);
   queueMicrotask(()=>{
     if(!mounted)return;
     try {
       const raw=localStorage.getItem(SAVE_KEY);
       if(raw){
         const c=validateCareer(JSON.parse(raw));
         if(c){activeCareer=c;setCareer(c);if(hasPendingPostseason(c)||getPendingInternationalAmateurSigning(c))setTab("season")}
         else setToast("이전 저장을 읽지 못했어요. 설정에서 저장 파일을 불러와 주세요.");
       }
     }catch{setToast("브라우저 저장을 읽지 못했어요. 파일을 불러오거나 새로 시작해 주세요.")}
     syncArchives();
     setLoaded(true);
   });
   return()=>{
     mounted=false;
     window.removeEventListener("storage",onStorage);
     scheduledTimers.forEach(clearTimeout);
   };
 },[]);
 useEffect(()=>{
   if(!loaded||!career)return;
   let active=true;
   queueMicrotask(()=>{
     if(!active)return;
     try {
       localStorage.setItem(SAVE_KEY,JSON.stringify(career));
       setSaving(true);
     }catch{
       setSaving(false);
       setToast("저장 공간이 부족해요. 설정에서 파일로 저장해 주세요.");
     }
   });
   return()=>{active=false};
 },[career,loaded]);
 useEffect(()=>{
   if(career?.phase!=="retired")return;
   let active=true;
   async function ensureRetirementArchived(retired:Career){
     try {
       // Recheck retired saves after reload in case the previous archive write was interrupted.
       const expected=getArchiveSummary(retired);
       const summary=readArchives().find(entry=>entry.id===retired.id);
       if(summary&&(Object.keys(expected) as (keyof Legacy)[]).every(key=>summary[key]===expected[key])){
         const saved=await readArchivedCareer(retired.id);
         if(saved?.phase==="retired"&&saved.year===retired.year&&saved.seed===retired.seed)return;
       }
       if(!active)return;
       const entries=await saveCareerArchive(retired,expected);
       if(active)setArchives(entries);
     }catch{
       if(active)setToast(ARCHIVE_SAVE_ERROR);
     }
   }
   void ensureRetirementArchived(career);
   return()=>{active=false};
 },[career]);
 useEffect(()=>{if(!toast)return;const t=setTimeout(()=>setToast(""),4500);return()=>clearTimeout(t)},[toast]);
 useEffect(()=>{document.querySelector(".main-content")?.scrollTo({top:0})},[tab,reviewed]);
 useEffect(() => {
   if (!drafting) return;
   const timer = window.setTimeout(() => {
     setReview(current => current === "drafting" ? "revealed" : current);
   }, 2000);
   return () => window.clearTimeout(timer);
 }, [drafting]);
 useEffect(() => {
   if (!pendingTrade) return;
   const timer = window.setTimeout(() => setRevealedTrade(pendingTrade), 2000);
   return () => window.clearTimeout(timer);
 }, [pendingTrade]);
 useEffect(() => {
   if (!loaded || creator || tab !== "home") return;
   const timer = window.setTimeout(() => {
     setJourney((journey + 1) % CAREER_JOURNEY_STAGES.length);
   }, 1000);
   return () => window.clearTimeout(timer);
 }, [creator, journey, loaded, tab]);
 const amateur=career?.amateur;
 const originalAffiliation=amateur?getAmateurAffiliation(amateur.affiliationId):undefined;
 const amateurCountry=originalAffiliation?AMATEUR_COUNTRIES[originalAffiliation.country]:undefined;
 const amateurOnly=career?.teamId===null;
 const college=amateur?.college;
 const affiliation=college?getCareerAffiliation(college.affiliationId):originalAffiliation;
 const amateurLabel=college?"대학 야구부":originalAffiliation?.kind==="school"?"고교 야구부":"야구 아카데미";
 const amateurGames=amateur?.history.reduce((games,season)=>games+season.stats.g,0)??0;
 const completedStageSeasons=amateur?.history.filter(season=>season.affiliationId===affiliation?.id).length??0;
 const stageSeasons=college?COLLEGE_SEASONS:amateurCountry?.seasons;
 const league=career?.leagueId?getLeague(career.leagueId):null;
 const team=career?.teamId?getTeam(career.teamId):null;
 const affiliationName=affiliation&&formatAffiliationName(affiliation,language);
 const teamName=amateurOnly?affiliationName:team?t(team.name):undefined;
 const latestAmateurSeason=amateur?.history.at(-1);
 const last=career?.history.at(-1)??latestAmateurSeason;
 const pendingPostseason=career!==null&&hasPendingPostseason(career);
 const pendingInternationalSigning=career?getPendingInternationalAmateurSigning(career):undefined;
 const totals=career?careerTotals(career):null;
 const attrs=career?.player.role==="pitcher"?PITCHER_ATTRIBUTES:BATTER_ATTRIBUTES;
 const draft=amateurOnly&&career.phase==="offseason"?latestAmateurSeason?.draft:undefined;
 const finalDraft=college?.year===COLLEGE_SEASONS;
 const draftStage=college?t(finalDraft?"대학 {year}학년 · 마지막 도전":"대학 {year}학년",{year:college.year})
   : originalAffiliation?.kind==="academy"?"아카데미 수료":"고교 졸업";
 const draftStatus=reviewed?(draft?.status==="drafted"?"지명":"미지명"):drafting?"진행 중":"결과 발표 대기";
 const amateurProgress=career?.phase==="retired"?(career.retirement?.reason==="voluntary"?"은퇴":"미지명 은퇴"):pendingInternationalSigning?"MLB 입단 제안 도착":draft?draftStatus:
   college?"시즌 종료 후 드래프트":"과정 종료 후 드래프트";
 const transferOffers=career?.teamId&&career.phase==="offseason"?getProfessionalOffseasonOffers(career):[];
 const selectedOfferId=transferOffers.find(offer=>offer.id===offerId)?.id??transferOffers[0]?.id;
 function start(id:LeagueId="KBO"){setInitialLeague(id);setCreator(true)}
 function openArchive(summary:Legacy){
   const request:ArchiveSelection={summary,loading:true};
   setArchiveSelection(request);
   const currentCareer=career?.id===summary.id?career:undefined;
   void readArchivedCareer(summary.id).then(saved=>{
     setArchiveSelection(current=>current===request?{summary,career:saved??currentCareer,loading:false}:current);
   },()=>{
     setArchiveSelection(current=>current===request?{
       summary,career:currentCareer,loading:false,
       error:currentCareer?undefined:"보관된 상세 기록을 읽지 못했어요.",
     }:current);
   });
 }

 async function onCreate(input:CreateCareerInput){
   if(replacingCareer.current)return;
   replacingCareer.current=true;
   try {
     const created=createCareer(input);
     if(career)setArchives(await saveCareerArchive(career));
     setCareer(created);
     setCreator(false);
     setTab("season");
     setOfferId("");
     setReview("pending");
   } catch (error) {
     setToast(error instanceof Error?error.message:"커리어를 만들지 못했어요.");
   }finally{
     replacingCareer.current=false;
   }
 }
 function runSeason(){if(!career||busy||career.phase!=="ready")return;playSeason(career)}
 function playSeason(current:Career){setBusy(true);setReview("pending");setProgress(0);let result:Career;try{result=simulateSeason(current)}catch{setBusy(false);setToast("시즌을 완료하지 못했어요. 저장 파일을 확인해 주세요.");return}for(let i=1;i<=4;i++)timers.current.push(setTimeout(()=>setProgress(i),i*350));timers.current.push(setTimeout(()=>{setCareer(result);setBusy(false);setTab("season");setOfferId(result.offers[0]?.id||"")},1650))}
 function revealNextPostseason(){
   if(!career||!pendingPostseason)return;
   setCareer(current=>current===career?advancePostseason(career):current);
 }
 function nextSeason(amateurSelectionId?:string){
   if(!career||career.phase!=="offseason"||pendingPostseason||pendingTrade)return;
   if(career.teamId!==null&&transferOffers.length===0)return;
   if(pendingInternationalSigning&&!pendingInternationalSigning.offers.some(offer=>offer.id===amateurSelectionId))return;
   try {
     const next=advanceOffseason(career,career.teamId===null?amateurSelectionId:selectedOfferId);
     setCareer(next);
     setReview("pending");
     setOfferId("");
     if(next.phase==="retired"){
       setTab("hall");
     }else if(career.teamId===null){
       setTab("season");
       if(next.teamId!==null){
         setToast(t("{team}에 입단했어요.",{team:t(getTeam(next.teamId).name)}));
       }else if(next.amateur.college&&!career.amateur.college){
         const nextCollege=getCareerAffiliation(next.amateur.college.affiliationId);
         const collegeName=nextCollege&&formatAffiliationName(nextCollege,language);
         setToast(collegeName?t("{college} 야구부에 진학했어요.",{college:collegeName}):"대학 야구부에 진학했어요.");
       }else{
         setToast(t("{year} 아마추어 시즌을 준비해요.",{year:next.year}));
       }
     }else{
       setTab("season");
       setToast(t("{year} 시즌을 준비합니다.",{year:next.year}));
     }
   }catch(error){setToast(error instanceof Error?error.message:"다음 단계로 진행하지 못했어요.")}
 }
 function declineInternationalSigning(){
   if(!career||!pendingInternationalSigning)return;
   try {
     const next=declineInternationalAmateurOffers(career);
     setCareer(next);
     setOfferId("");
     setReview("drafting");
   }catch(error){setToast(error instanceof Error?error.message:"드래프트를 시작하지 못했어요.")}
 }
 function requestOffseasonTrade(){
   if(!career||career.teamId===null||busy)return;
   const next=requestTrade(career);
   if(next)setCareer(next);
 }
 function confirmOffseasonTrade(){
   if(!career||!pendingTrade||!tradeResultVisible)return;
   const next=confirmTrade(career);
   if(!next)return;
   setCareer(next);
   setRevealedTrade(undefined);
   if(pendingTrade.status==="approved"){
     setReview("pending");
     setOfferId("");
     go("season");
   }else{
     setReview("revealed");
     setTab("season");
   }
 }
 function retire(){
   if(!career||busy||career.phase==="retired")return;
   const retired=retireCareer(career);
   setRetiring(false);
   if(retired.phase!=="retired")return;
   setCareer(retired);
   go("hall");
 }
 function train(key:string){if(!career||career.phase==="retired")return;if(!career.training.includes(key)&&career.training.length>=2){setToast("집중 육성은 최대 두 개까지 선택할 수 있어요.");return}const t=career.training.includes(key)?career.training.filter(x=>x!==key):[...career.training,key];if(!t.length){setToast("집중 육성을 한 개 이상 선택해 주세요.");return}setCareer({...career,training:t})}
 function exportSave(){if(!career)return;const url=URL.createObjectURL(new Blob([JSON.stringify({format:"bench-to-hall",version:1,career},null,2)],{type:"application/json"}));const a=document.createElement("a");a.href=url;a.download=`${t("비 더 레전드")}-${career.player.name}-${career.year}.json`;a.click();URL.revokeObjectURL(url);setToast("커리어를 파일로 저장했어요.")}
 async function importSave(file?:File){
   if(!file||replacingCareer.current)return;
   replacingCareer.current=true;
   try {
     if(file.size>12000000){setToast("12MB 이하의 저장 파일을 선택해 주세요.");return}
     const value=JSON.parse(await file.text());
     const c=validateCareer(value?.career??value);
     if(!c){setToast("올바른 커리어 저장 파일을 선택해 주세요.");return}
     if(career)setArchives(await saveCareerArchive(career));
     setCareer(c);
     setSettings(false);
     setTab(hasPendingPostseason(c)||getPendingInternationalAmateurSigning(c)?"season":"home");
     setOfferId("");
     setReview("pending");
     setToast("커리어를 불러왔어요.");
   }catch(error){
     setToast(error instanceof Error&&!(error instanceof SyntaxError)?error.message:"올바른 커리어 저장 파일을 선택해 주세요.");
   }finally{
     replacingCareer.current=false;
     if(importRef.current)importRef.current.value="";
   }
 }
 const go=(id:Tab)=>{setTab(id);window.scrollTo({top:0,behavior:"smooth"})};
 if(creator)return <div className="app-shell creator-shell">
   <Creator initialLeague={initialLeague} onClose={()=>setCreator(false)} onCreate={onCreate} hasCareer={!!career}/>
   {toast&&<div className="toast" role="status">{t(toast)}</div>}
 </div>;
 const retiredActions=career?.phase==="retired"?<div className="retired-career-actions">
   <button type="button" className="button primary" onClick={()=>go("hall")}><Trophy size={19}/> {t("나의 레거시 보기")}</button>
   <button type="button" className="button secondary" onClick={()=>start()}><Plus size={18}/> {t("새로운 커리어 시작하기")}</button>
 </div>:null;
 return <div className={`app-shell site reference-shell slb-clone toss-app ${!career?"is-new":""} ${tab==="season"&&career?.phase==="offseason"&&!reviewed?"showing-result":""}`}>
 <div className="workspace"><header className="t-appbar">
   {tab==="ranking" ? <div className="ranking-appbar-title">
     <button type="button" className="icon-btn" onClick={()=>go("home")} aria-label={t("홈으로 돌아가기")}><ArrowLeft size={21} aria-hidden="true"/></button>
     <h1>{t("포지션별 랭킹")}</h1>
   </div> : <div className="t-appbar-title"><h1>{t(tab==="home"?"비 더 레전드":tab==="hall"?"명예의 전당":NAV.find(n=>n.id===tab)?.label??"")}</h1>{career&&<span className={`saved ${saving?"":"failed"}`}>{saving?t("자동 저장됨"):t("파일 저장 필요")}</span>}</div>}
   <div className="t-header-links"><LanguagePicker/><button className="icon-btn" onClick={()=>setGuide(true)} aria-label={t("게임 가이드")}><BookOpen size={19}/></button><button className="icon-btn" onClick={()=>setSettings(true)} aria-label={t("설정과 저장")}><Settings2 size={19}/></button></div>
 </header>
 <main className={`main-content${tab==="home"&&retiredActions?" has-retired-home-actions":""}`}>{!loaded?<div className="loading"><BrandBall size={36}/><p>{t("클럽하우스 문을 열고 있어요.")}</p></div>:<>
 {tab==="home"&&<>
 {!career ? <section className="t-card home-intro">
   <p className="t-label">{t("아마추어 야구에서 시작해요")}</p>
   <h2>Be The Legend</h2>
   <p className="t-sub">{t("한 시즌의 활약과 선택이 쌓여 커리어가 돼요.")}<br/>{t("데뷔, 리그 MVP, 명예의 전당까지 도전해 보세요.")}</p>
 </section> : <section className="t-card current-player">
   <div className="current-player-top">
     <Avatar avatar={career.player.avatar}/>
     <div>
        <p className="t-label">{t(amateurOnly?"{year} 아마추어 시즌":"{year} 시즌",{year:career.year})} · {t("{age}세",{age:career.player.age})}</p>
       <h2>{career.player.name}</h2>
        <p className="current-affiliation">
          {career.teamId===null ? affiliation&&<AmateurMark id={affiliation.id}/> : <TeamMark id={career.teamId}/>}
          <span>{teamName} · {t(getPositionLabel(career.player.position))}</span>
        </p>
       <span className="t-blue">{t(STYLE_LABELS[career.player.style]||career.player.style)}</span>
     </div>
     <strong className="current-overall"><small>OVR</small>{getOverall(career.player)}</strong>
   </div>
   <div className="t-kv">
      {amateurOnly ? <>
        <div><span>{t("현재 과정")}</span><b>{amateurCountry?.flag} {college?t("대학 {year}학년",{year:college.year}):t(amateurLabel)}</b></div>
        <div><span>{t("과정 내 시즌 완료")}</span><b>{completedStageSeasons} / {stageSeasons}</b></div>
        <div><span>{t("드래프트")}</span><b>{t(amateurProgress)}</b></div>
     </> : <>
       <div><span>{t("소속 리그")}</span><b>{league&&t(league.name)}</b></div>
       <div><span>{t("프로 경력")}</span><b>{t("{count}시즌",{count:career.history.length})}</b></div>
       <div><span>{career.player.role==="batter"?t("통산 안타 · 홈런"):t("통산 승리 · 탈삼진")}</span><b>{career.player.role==="batter"?t("{hits}안타 {homers}홈런",{hits:totals!.h,homers:totals!.hr}):t("{wins}승 {strikeouts}탈삼진",{wins:totals!.w,strikeouts:totals!.so})}</b></div>
     </>}
   </div>
 </section>}
 <section className="t-card cj" aria-label={t("커리어 여정")}>
   <div id="career-journey-scene" className="cj-stage" role="img" aria-label={t(journeyStage.imageAlt)}
     style={{ backgroundPosition: `${(journey % 3) * 50}% ${Math.floor(journey / 3) * 100}%` }} />
   <p className="cj-caption">{t(journeyStage.caption)}</p>
   <ol className="cj-steps">
     {CAREER_JOURNEY_STAGES.map((stage, index) => <li key={stage.label}>
       <button type="button" className={journey === index ? "on" : ""} aria-controls="career-journey-scene"
         onClick={() => setJourney(index)} aria-pressed={journey === index}>
         <span aria-hidden="true" />{t(stage.label)}
       </button>
     </li>)}
   </ol>
 </section>
 <section className="t-card rt-card"><div className="t-card-head"><h3>{t("나의 레전드")}</h3><button type="button" onClick={()=>go("hall")}>{t("전체 보기")} <ChevronRight size={15}/></button></div>{archives.length?<div className="rt-list">{archives.slice().sort((a,b)=>b.score-a.score).slice(0,3).map((c,i)=><button key={c.id} className="rt-row" onClick={()=>go("hall")}><span className="rt-rank">{i+1}</span><Avatar avatar={c.avatar} small/><span className="rt-player"><b>{c.name}</b><small>{t(getPositionLabel(c.position))} · {t("{count}시즌",{count:c.seasons})}</small></span><span className="rt-score">{c.hall&&<Trophy size={15}/>} {c.peakOverall??"—"}<small>{t("최고 OVR")}</small></span></button>)}</div>:<div className="rt-empty"><Avatar small/><div><b>{t("첫 번째 전설을 기다리고 있어요")}</b><p>{t("커리어를 완성하고 이곳에 이름을 남겨 보세요.")}</p></div></div>}</section>
 {/*<section className="t-card league-list-card"><div className="t-card-head"><h3>네 개의 리그, 나만의 야구 인생</h3></div>{LEAGUES.map(l=><button type="button" className="league-list-row" key={l.id} onClick={()=>setExplore(l.id)}><span className="league-flag">{l.flag}</span><span><b>{l.name}</b><small>{teamsForLeague(l.id).length}개 구단 · {l.games}경기</small></span><ChevronRight size={18}/></button>)}</section>*/}
 <button type="button" className="t-card ranking-entry" onClick={()=>go("ranking")}>
   <BarChart3 size={19} aria-hidden="true"/><span>{t("랭킹 보기")}</span><ChevronRight size={18} aria-hidden="true"/>
 </button>
 <div className="home-fixed-action">{retiredActions??<button type="button" className="button primary" onClick={()=>career?go("season"):start()}>{!career?t("새로운 인생 시작하기"):career.phase==="ready"?t("{year} 시즌 준비하기",{year:career.year}):pendingPostseason?t("포스트시즌 이어가기"):t("시즌 결과 확인하기")}</button>}</div>
 </>}
 {tab==="ranking"&&<PositionRankingView/>}
 {tab==="season"&&(!career
   ? <Empty title={t("첫 시즌을 시작해 보세요")} text={t("고교 야구부나 아카데미에서 첫 시즌을 뛰어요.")} onStart={()=>start()}/>
   : <>
     <div className="page-heading">
       <div>
          <span className="eyebrow">{amateurOnly?(college?t("대학 {year}학년",{year:college.year}):t("아마추어 {year}년 차",{year:career.season})):t("{year}번째 시즌",{year:String(career.season).padStart(2,"0")})}</span>
         <h1>{career.phase==="ready"?t("{year}, 새로운 시즌의 문 앞에서.",{year:career.year}):career.phase==="retired"?t("마지막 이닝까지, 수고했어요."):t("{year} 시즌, 이렇게 기억될 거예요.",{year:last?.year??career.year})}</h1>
       </div>
        <span className="league-tag">{amateurOnly?t(amateurLabel):career.leagueId}</span>
     </div>
     {career.phase==="ready" ? <><div className="season-prep">
       <section className="panel prep-main">
         <div className="prep-team">
            {career.teamId!==null ? <TeamMark id={career.teamId} large/> : <AmateurMark id={affiliation?.id??career.amateur.affiliationId} large/>}
           <div>
              <span className="eyebrow">{amateurOnly?`${t(affiliation?.region??"")} · ${t(amateurLabel)}`:`${t(league?.country??"")} · ${t(league?.name??"")}`}</span>
             <h2>{teamName}</h2>
              <p>{t(getPositionLabel(career.player.position))} · {t("{age}세",{age:career.player.age})} · {amateurOnly&&college?t("{year}학년",{year:college.year}):t("{year}년 차",{year:career.season})}</p>
           </div>
           <span className="prep-number">{career.year}</span>
         </div>
         <div className="line"/>
         <h3>{t("이번 시즌, 무엇을 키울까요?")}</h3>
         <p className="muted">{t("집중할 능력치를 최대 두 개 골라 주세요.")}</p>
         <div className="training-grid">
           {attrs.map(key=><button key={key} className={`training-chip ${career.training.includes(key)?"selected":""}`} aria-pressed={career.training.includes(key)} onClick={()=>train(key)}>
             {t(ATTRIBUTE_LABELS[key])}<strong>{Math.round(career.player.attributes[key])}</strong>{career.training.includes(key)&&<Check size={15}/>}
           </button>)}
         </div>
         <h3>{t("나의 시즌 운영")}</h3>
         <div className="plan-options">
           {PLANS.map(p=><button key={p.id} className={`plan-option ${career.plan===p.id?"selected":""}`} onClick={()=>setCareer({...career,plan:p.id})} aria-pressed={career.plan===p.id}>
             <p.icon size={22}/><strong>{t(p.name)}</strong><small>{t(p.text)}</small><span className="radio-circle">{career.plan===p.id&&<span/>}</span>
           </button>)}
         </div>
         <div className="season-launch">
           <div><strong>{t("준비가 됐다면, 플레이볼.")}</strong><p>{t("한 시즌의 출전, 성장, 이야기까지 한 번에 진행해요.")}</p></div>
            <button className="button primary" onClick={runSeason} disabled={busy}><Play size={17} fill="currentColor"/>{t(amateurOnly?(college?"{year} 대학 시즌 보내기":"{year} 아마추어 시즌 보내기"):"{year} 시즌 보내기",{year:career.year})}</button>
         </div>
       </section>
       <aside className="prep-aside">
         <section className="panel condition-card">
           <span className="eyebrow">PLAYER CONDITION</span><h3>{t("좋은 시즌은 좋은 몸에서")}</h3>
           {[{label:"건강",value:career.health,icon:Heart},{label:"피로",value:career.fatigue,icon:CircleDot},{label:"자신감",value:career.morale,icon:Star}].map(c=><div className="condition" key={c.label}>
             <span><c.icon size={15}/>{t(c.label)}</span><strong>{Math.round(c.value)}<small>/100</small></strong>
             <div><i style={{width:`${c.value}%`,background:c.label==="피로"?"var(--orange)":"var(--green)"}}/></div>
           </div>)}
         </section>
          {!amateurOnly&&<section className="contract-note">
           <ArrowLeftRight size={23}/><h3>{t("계약은 또 하나의 선택")}</h3>
           <p>{t("높은 연봉, 더 많은 출전, 새로운 리그. 다음 무대를 골라보세요.")}</p>
           <div><span>{t("현재 연봉")}</span><strong>{money(career.salary,language)}</strong></div>
           <div><span>{t("계약 잔여")}</span><strong>{t("{count}년",{count:career.contractYears})}</strong></div>
         </section>}
       </aside>
     </div>
       <button type="button" className="button secondary wide-button" onClick={()=>setRetiring(true)} disabled={busy}>{t("지금 은퇴하기")}</button>
     </> : <>
       {last&&(!reviewed||pendingPostseason)&&<SeasonResultView result={last} onDetail={()=>setDetail({season:last})}
         onPostseasonDetail={()=>setDetail({season:last,initialView:"postseason"})} onAdvancePostseason={revealNextPostseason}/>}
        {career.phase==="offseason"&&reviewed&&!pendingPostseason&&(pendingInternationalSigning&&amateurCountry
          ? <InternationalAmateurOffers offers={pendingInternationalSigning.offers} domesticLeague={amateurCountry.leagueId}
              selectedId={offerId} onSelect={setOfferId} onAccept={nextSeason} onDecline={declineInternationalSigning}/>
          : draft
          ? <DraftResultView result={draft} stage={t(draftStage)} college={!!college} finalDraft={finalDraft}
              admissions={latestAmateurSeason?.admissions} onContinue={nextSeason}/>
          : amateurOnly
         ? <section className="panel offer-section">
             <div className="section-heading">
               <div>
                  <span className="eyebrow">{t(amateurLabel)} · {t("{count}시즌 완료",{count:`${completedStageSeasons}/${stageSeasons}`})}</span>
                 <h2>{t("{team}에서 계속 뛰어요",{team:affiliationName??""})}</h2>
               </div>
               <CalendarDays size={25}/>
             </div>
             <div className="offer-actions"><button className="button primary" onClick={()=>nextSeason()}>{t("다음 아마추어 시즌으로")} <ArrowRight size={18}/></button></div>
           </section>
         : career.teamId!==null&&<ProfessionalOffseason career={career} offers={transferOffers} selectedId={selectedOfferId}
             onSelect={setOfferId} onContinue={()=>nextSeason()} onRequestTrade={requestOffseasonTrade} onRetire={retire}/>)}
        {career.phase==="offseason"&&!reviewed&&!pendingPostseason&&<div className="result-fixed-action"><button type="button" className="button primary"
          disabled={drafting} onClick={()=>setReview(draft?"drafting":"revealed")}>{pendingInternationalSigning?t("MLB 오퍼 보기"):draft?t("드래프트 결과 보기"):t("확인")}</button></div>}
       {retiredActions}
     </>}
   </>)}

  {tab==="records"&&(!career
    ? <Empty title={t("아직 선수 기록이 없어요")} text={t("선수를 만들면 프로필과 시즌 기록을 여기서 볼 수 있어요.")} onStart={()=>start()}/>
    : <>
      <div className="page-heading">
        <h1>{t("선수 프로필")}</h1>
        <button type="button" className="button secondary small-button" onClick={exportSave}><Download size={15}/> {t("기록 저장")}</button>
      </div>
      <div className="player-page-grid">
        <section className="player-card">
          <span className="eyebrow">PLAYER CARD</span>
          <Avatar avatar={career.player.avatar}/><h2>{career.player.name}</h2>
          <p>{t(career.player.nationality)} · {t("{age}세",{age:career.player.age})} · {t(getPlayerHandLabel(career.player.role,career.player.hand))}</p>
          <div className="player-card-team">
            {career.teamId!==null?<TeamMark id={career.teamId}/>:<AmateurMark id={affiliation?.id??career.amateur.affiliationId}/>} {teamName}
          </div>
          {originalAffiliation&&(!amateurOnly||college)&&<p className="player-start-affiliation">{t("시작 소속")} · {formatAffiliationName(originalAffiliation,language)}</p>}
          <div className="card-ovr"><span>OVR</span><strong>{getOverall(career.player)}</strong><div><span>{t(getPositionLabel(career.player.position))}</span><small>{t(STYLE_LABELS[career.player.style]||career.player.style)}</small></div></div>
        </section>
        <section className="panel attributes-panel">
          <div className="section-heading"><div><span className="eyebrow">THE DETAILS MAKE THE DIFFERENCE</span><h2>{career.player.role==="batter"?t("타자 능력치"):t("투수 능력치")}</h2></div><Target size={23}/></div>
          {attrs.map(key=><div className="attribute-row" key={key}><span>{t(ATTRIBUTE_LABELS[key])}{career.training.includes(key)&&<Target size={12}/>}</span><div><i style={{width:`${career.player.attributes[key]}%`}}/></div><strong>{Math.round(career.player.attributes[key])}</strong></div>)}
          <div className="attribute-footer"><span><Target size={14}/> {t("집중 육성 중")}</span><p>{t("시즌 준비 화면에서 육성 방향을 바꿀 수 있어요.")}</p></div>
        </section>
      </div>
      <div className="quick-stats">
        {amateurOnly?<StatTile label={t("과정 내 시즌 완료")} value={`${completedStageSeasons} / ${stageSeasons}`} detail={t(amateurLabel)}/>
          :<StatTile label={t("현재 연봉")} value={money(career.salary,language)} detail={t("계약 {count}년 남음",{count:career.contractYears})}/>}
        <StatTile label={t("최고 OVR")} value={totals!.peakOverall}/>
        {amateurOnly?<StatTile label={t("아마추어 출전 경기")} value={amateurGames} detail={t("완료 시즌 누적")}/>
          :<StatTile label={t("프로 출전 경기")} value={totals!.g} detail={t("{count}시즌 누적",{count:career.history.length})}/>}
        {amateurOnly&&<StatTile label={t("드래프트")} value={t(amateurProgress)}/>}
      </div>
      {!career.history.length&&!amateur?.history.length&&<section className="panel">
        <div className="section-heading"><h2>{t("시즌 기록")}</h2></div>
        <p className="muted">{t("첫 시즌을 마치면 이곳에서 성적을 볼 수 있어요.")}</p>
      </section>}
     {career.history.length>0&&<>
       <div className="quick-stats">
         {career.player.role==="batter"?<>
           <StatTile label={t("프로 통산 타율")} value={decimal(totals!.avg)}/><StatTile label={t("프로 통산 안타")} value={totals!.h}/><StatTile label={t("프로 통산 홈런")} value={totals!.hr}/><StatTile label={t("프로 통산 OPS")} value={decimal(totals!.ops)}/>
         </>:<>
           <StatTile label={t("프로 통산 평균자책점")} value={totals!.era.toFixed(2)}/><StatTile label={t("프로 통산 승리")} value={totals!.w}/><StatTile label={t("프로 통산 탈삼진")} value={totals!.so}/><StatTile label={t("프로 통산 이닝")} value={totals!.innings}/>
         </>}
       </div>
       <RecordsTable title={t("프로 정규시즌 성적")} role={career.player.role} seasons={career.history.filter(season=>recordLeague==="all"||season.leagueId===recordLeague)} onDetail={season=>setDetail({season})} filter={
         <select aria-label={t("기록 리그 필터")} value={recordLeague} onChange={event=>setRecordLeague(event.target.value)}>
           <option value="all">{t("모든 리그")}</option>{LEAGUES.map(l=><option key={l.id}>{l.id}</option>)}
         </select>
       }/>
       <TrophyCabinet key={career.id} awards={getCabinetAwards(career)}/>
     </>}
     {amateur&&amateur.history.length>0&&<RecordsTable title={t("아마추어 시즌 성적")} role={career.player.role} seasons={amateur.history} onDetail={season=>setDetail({season})}/>}
     {career.phase!=="retired"&&career.history.length>0&&<section className="retire-panel">
       <div><h3>{t("마지막 인사를 준비하고 있나요?")}</h3><p>{t("커리어를 마무리하고 나만의 레거시를 확인할 수 있어요.")}</p></div>
       <button type="button" className="button secondary" onClick={()=>setRetiring(true)}>{t("은퇴 결정하기")} <ArrowRight size={16}/></button>
     </section>}
   </>)}

 {tab==="hall"&&<><div className="page-heading"><div><span className="eyebrow">THE GAME ENDS. THE LEGACY DOESN’T.</span><h1>{t("기록을 넘어, 이름을 남기다.")}</h1></div><Trophy size={28} className="gold-icon"/></div><section className="hall-hero"><span className="hall-laurel">❧</span><span className="eyebrow">HALL OF FAME</span><h2>{t("명예의 전당")}</h2><p>{t("유니폼은 바뀌어도, 그라운드에 남긴 이야기는 영원합니다.")}</p><div className="hall-line"><span/><BrandBall size={26}/><span/></div>{career?.phase==="retired"?<div className="retirement-result"><Avatar avatar={career.player.avatar}/><span className="hall-result-badge">{career.retirement?.hallOfFame?t("명예의 전당 헌액"):t("나의 커리어, 그 마지막 장")}</span><h3>{career.player.name}</h3><strong>{t(career.retirement?.title??"")}</strong><p>{t(career.retirement?.summary??"")}</p><div className="retirement-numbers"><span><b>{amateurOnly?amateur?.history.length:career.history.length}</b>{t("시즌")}</span><span><b>{amateurOnly?amateurGames:totals?.g}</b>{t("경기")}</span><span><b>{totals?.peakOverall}</b>{t("최고 OVR")}</span></div><button className="button gold-button" onClick={()=>start()}>{t("새로운 전설 시작하기")} <ArrowRight size={17}/></button></div>:<div className="hall-invitation"><Trophy size={52}/><h3>{t("언젠가, 이곳에 당신의 이름이.")}</h3><p>{t("오랜 활약과 특별한 기록, 수상의 순간이 모여 레거시가 됩니다.")}<br/>{t("은퇴 후 명예의 전당에 도전해 보세요.")}</p>{totals&&<small>{t("최고 OVR")} {totals.peakOverall}</small>}<button className="button gold-button" onClick={()=>career?go("season"):start()}>{career?t("나의 커리어 이어가기"):t("첫 번째 발자국 남기기")}<ArrowRight size={17}/></button></div>}</section>
 <section className="panel hall-archives">
   <div className="section-heading">
     <div><span className="eyebrow">MY LEGENDS</span><h2>{t("나의 야구 인생들")}</h2></div>
   </div>
   {archives.length?<div className="archive-grid">{archives.map(c=><button type="button" className="archive-card" key={c.id} onClick={()=>openArchive(c)} aria-label={t("{name} 기록 보기",{name:c.name})}>
     <Avatar avatar={c.avatar} small/>
     <span className="archive-card-copy"><small>{c.start} — {c.end}</small><strong>{c.name}</strong><small>{t("{count}시즌",{count:c.seasons})} · {t(getPositionLabel(c.position))} · {c.hall?t("명예의 전당"):t("나만의 레거시")}</small></span>
     <span className="archive-score">{c.peakOverall??"—"}<small>OVR</small></span><ChevronRight size={18} aria-hidden="true"/>
   </button>)}</div>:<div className="archive-empty"><Star size={23}/><p>{t("첫 번째 야구 인생을 완성해 보세요.")}</p></div>}<p className="hall-footnote">{t("게임 내 통합 명예의 전당으로, 실제 리그의 헌액 제도와 별도로 평가합니다.")}</p></section></>}
 <footer className="kickru-footer"><p>{t("비 더 레전드")}</p><nav aria-label={t("게임 안내")}><button onClick={()=>setGuide(true)}>{t("게임 가이드")}</button><button onClick={()=>go("hall")}>{t("명예의 전당")}</button><button onClick={()=>setSettings(true)}>{t("저장 설정")}</button></nav><small>{t("© 2026 · 구단·리그 명칭의 권리는 각 권리자에게 있습니다.")}</small></footer></>}
 </main></div><nav className="mobile-nav t-tabbar" aria-label={t("메뉴")}>{NAV.map(n=><button key={n.id} type="button" className={tab===n.id?"active":""} aria-current={tab===n.id?"page":undefined} onClick={()=>go(n.id)}><n.icon size={20} aria-hidden="true"/><span>{t(n.label)}</span></button>)}</nav>

 {guide&&<HelpDialog onClose={()=>setGuide(false)} initialLeague={career?.leagueId} player={career?.player}/>}
 {settings&&<Modal title={t("나의 클럽하우스 설정")} onClose={()=>setSettings(false)}><div className="settings-section"><h3>{t("커리어를 안전하게 보관하세요")}</h3><p>{t("진행은 이 브라우저에 자동 저장돼요. 다른 기기에서 이어 하려면 저장 파일을 옮겨 주세요.")}</p><div className="settings-buttons"><button className="button primary" onClick={exportSave} disabled={!career}><Download size={18}/> {t("파일로 저장")}</button><button className="button secondary" onClick={()=>importRef.current?.click()}><Upload size={18}/> {t("파일 불러오기")}</button></div></div><div className="settings-section"><h3>{t("또 다른 야구 인생")}</h3><p>{t("새 선수를 만들면 현재 커리어의 기록을 보관합니다. 명예의 전당에서 다시 볼 수 있어요.")}</p><button className="button secondary" onClick={()=>{setSettings(false);start()}}><Plus size={18}/> {t("새로운 커리어 시작")}</button></div><div className="guide-note"><BookOpen size={18}/><p>{t("구단·리그 명칭의 권리는 각 권리자에게 있습니다. 비공식 야구 커리어 시뮬레이션 · v1.0")}</p></div></Modal>}
 {explore&&<Modal title={t("{league}, 당신이 뛸 무대",{league:explore})} onClose={()=>setExplore(null)} wide><div className="league-explore-head"><span>{getLeague(explore).flag}</span><div><h3>{t(getLeague(explore).name)}</h3><p>{t(getLeague(explore).description)}</p></div><strong>{teamsForLeague(explore).length}<small>CLUBS</small></strong></div><div className="team-explore-grid">{teamsForLeague(explore).map(club=><div key={club.id}><TeamMark id={club.id}/><span>{t(club.name)}</span></div>)}</div><div className="explore-footer"><p>{career?t("다른 리그 진출은 시즌 종료 후 계약 제안에서 선택할 수 있어요."):t("아마추어 시즌을 마치고 첫 프로 계약에 도전해요.")}</p><button className="button primary" onClick={()=>{const l=explore;setExplore(null);if(!career)start(l);else go("season")}}>{career?t("나의 시즌으로"):t("아마추어부터 시작하기")}<ArrowRight size={18}/></button></div></Modal>}
 {archiveSelection&&<ArchivedCareerDetails key={archiveSelection.summary.id} summary={archiveSelection.summary}
   career={archiveSelection.career} loading={archiveSelection.loading} error={archiveSelection.error}
   onClose={()=>setArchiveSelection(null)}/>}
 {detail&&<Modal title={t("affiliationId" in detail.season?"{year} 아마추어 시즌 상세 기록":"{year} 시즌 상세 기록",{year:detail.season.year})} onClose={()=>setDetail(null)} wide>
   <SeasonDetail result={detail.season} initialView={detail.initialView} showDraft={!draft||reviewed||detail.season.year!==latestAmateurSeason?.year}/>
 </Modal>}
 {retiring&&<Modal title={t("유니폼을 내려놓을 준비가 됐나요?")} onClose={()=>setRetiring(false)}><p className="retire-confirm">{pendingPostseason?t("진행 중인 포스트시즌을 마무리하고 은퇴합니다. "):t("지금까지의 기록으로 커리어를 마무리합니다. ")}{t("은퇴한 커리어의 상세 기록은 명예의 전당에 보관됩니다.")}</p><div className="settings-buttons"><button className="button secondary" onClick={()=>setRetiring(false)}>{t("아직 더 뛸래요")}</button><button className="button primary" onClick={retire}>{t("은퇴하고 레거시 보기")}</button></div></Modal>}
 {busy&&<Modal title={t("당신의 시즌이 펼쳐지고 있어요")} onClose={()=>{}} locked><div className="sim-progress"><span className="spinning-ball"><BrandBall size={52}/></span><h3>{[t("스프링캠프의 문을 열어요"),t("첫 타석, 첫 마운드를 지나"),t("한 경기씩 기록을 쌓고 있어요"),t("땀방울이 성장으로 바뀝니다"),t("시즌의 마지막 페이지를 정리해요")][progress]}</h3><div className="sim-track"><i style={{width:`${Math.min(100,progress*25+8)}%`}}/></div><p>{t("{name} 선수의 {year} 시즌",{name:career?.player.name??"",year:career?.year??""})}</p></div></Modal>}
 {drafting&&draft&&<Modal title={t("드래프트 진행 중")} onClose={()=>{}} locked>
   <div className="sim-progress">
     <span className="spinning-ball" aria-hidden="true"><BrandBall size={52}/></span>
     <p>{t("{league} 신인 드래프트",{league:draft.leagueId})}</p>
   </div>
 </Modal>}
 {pendingTrade&&<Modal title={!tradeResultVisible?t("트레이드 요청 검토 중"):pendingTrade.status==="approved"?t("트레이드 승인"):t("트레이드 거절")} onClose={()=>{}} locked>
   {tradeResultVisible?<div className="trade-result">
     <div role="status">
       {pendingTrade.status==="approved"?<div className="trade-result-team">
         <TeamMark id={pendingTrade.teamId} large/>
         <div><strong>{t(getTeam(pendingTrade.teamId).name)}</strong><p>{t("새 구단에서 다음 시즌을 준비해요.")}</p></div>
       </div>:<p>{t("소속 구단이 요청을 거절했어요. 확인을 누르면 계약 화면으로 돌아가요.")}</p>}
     </div>
     <button type="button" className="button primary" onClick={confirmOffseasonTrade} autoFocus>{t("확인")}</button>
   </div>:<div className="sim-progress">
     <span className="spinning-ball" aria-hidden="true"><BrandBall size={52}/></span>
     <p role="status">{t("소속 구단이 요청을 검토하고 있어요.")}</p>
   </div>}
 </Modal>}
 <input ref={importRef} type="file" accept=".json,application/json" hidden onChange={e=>importSave(e.target.files?.[0])}/>{toast&&<div className="toast" role="status"><CheckCircle2 size={18}/>{t(toast)}</div>}
 </div>
}
