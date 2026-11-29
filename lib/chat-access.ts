export interface ChannelAccessInput {
  userRole: string;
  /** Estado de la participación del usuario en la misión del canal. */
  missionStatus: string | null;
  channelType: string;
  /** true si el usuario es dueño del canal (empresa china del canal). */
  isChannelOwner?: boolean;
  /** true si el participante AR tiene interacción con la empresa del canal. */
  hasInteractionWithCompany?: boolean;
}

/**
 * Reglas de acceso a canales de chat:
 * - admin → todos los canales (moderación).
 * - participante confirmado → general, sector, DM.
 * - canal `company`: dueño (empresa CN) o participante AR con interacción.
 * - pendiente/cancelado → sin acceso.
 */
export function canAccessChannel(input: ChannelAccessInput): boolean {
  const {
    userRole,
    missionStatus,
    channelType,
    isChannelOwner,
    hasInteractionWithCompany
  } = input;

  if (userRole === 'admin') return true;
  if (missionStatus !== 'confirmed') return false;

  switch (channelType) {
    case 'general':
    case 'sector':
      return true;
    case 'company':
      if (userRole === 'participante_cn') return isChannelOwner === true;
      return hasInteractionWithCompany === true;
    case 'dm':
      return true; // la pertenencia al DM se valida por membresía
    default:
      return false;
  }
}
