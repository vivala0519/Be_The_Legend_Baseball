import { BATTING_TITLE_NAMES } from './award-trophies';
import { isFieldingPosition } from './fielding';
import { POSTSEASON_CHAMPIONSHIP_AWARD, REGULAR_SEASON_CHAMPIONSHIP_AWARD, type Award, type LeagueId } from './game-types';

const teamTrophies = [REGULAR_SEASON_CHAMPIONSHIP_AWARD, POSTSEASON_CHAMPIONSHIP_AWARD];
const batterTrophies = ['MVP', '신인왕', '골든글러브'];
const pitcherTitles = {
  SP: ['다승왕', '승률왕', '평균자책점 1위', '탈삼진왕'],
  RP: ['평균자책점 1위', '탈삼진왕', '홀드왕', '세이브왕', '최우수 불펜'],
  CP: ['탈삼진왕', '세이브왕', '최우수 불펜'],
};

export function getAvailableTrophies(leagueId: LeagueId, position: string): readonly Pick<Award, 'name' | 'leagueId'>[] {
  const names = [...teamTrophies];
  if (isFieldingPosition(position)) {
    names.push(...batterTrophies);
    if (leagueId === 'MLB') names.push('행크 애런상', '실버슬러거');
    names.push(...BATTING_TITLE_NAMES);
  } else if (position === 'SP' || position === 'RP' || position === 'CP') {
    // Closers cannot reach the qualified innings used by MVP and the ERA title.
    if (position !== 'CP') names.push('MVP');
    names.push('신인왕');
    if (leagueId === 'MLB') names.push('사이영상');
    else if (position !== 'CP') names.push('최우수 투수');
    names.push(...pitcherTitles[position]);
  } else {
    return [];
  }
  return names.map(name => ({ name, leagueId }));
}
