import { useState, useEffect, type ChangeEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Send, CheckCircle, XCircle, Loader2, Upload, FileSpreadsheet } from 'lucide-react';
import { messageApi, contactApi, leadImportApi, type LeadImportSummary } from '../services/api';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useRole } from '../hooks/useRole';
import { useSessionsQuery, useSessionGroupsQuery } from '../hooks/queries';
import { PageHeader } from '../components/PageHeader';
import { inferPhoneColumn, parseCsv } from '../utils/csv';
import './MessageTester.css';

interface ApiResponse {
  success: boolean;
  messageId?: string;
  timestamp: string;
  error?: string;
}

const messageTypes = ['text', 'image', 'video', 'audio', 'document'] as const;

interface PendingLeadImport {
  sourceName: string;
  headers: string[];
  rows: Record<string, string>[];
}

function createClientImportKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return `csv-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function MessageTester() {
  const { t } = useTranslation();
  useDocumentTitle(t('messageTester.title'));
  const { canWrite } = useRole();
  const { data: allSessions = [], isLoading: loadingSessions } = useSessionsQuery();
  const sessions = allSessions.filter(s => s.status === 'ready');
  const [session, setSession] = useState('');
  const [recipient, setRecipient] = useState('');
  const [recipientType, setRecipientType] = useState<'personal' | 'group'>('personal');
  const [selectedGroup, setSelectedGroup] = useState('');
  const [messageType, setMessageType] = useState<typeof messageTypes[number]>('text');
  const [content, setContent] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [response, setResponse] = useState<ApiResponse | null>(null);
  const [pendingLeadImport, setPendingLeadImport] = useState<PendingLeadImport | null>(null);
  const [phoneColumnKey, setPhoneColumnKey] = useState('');
  const [defaultCountryCode, setDefaultCountryCode] = useState('91');
  const [leadImports, setLeadImports] = useState<LeadImportSummary[]>([]);
  const [leadImportLoading, setLeadImportLoading] = useState(false);
  const [leadImportError, setLeadImportError] = useState<string | null>(null);
  const [leadImportNotice, setLeadImportNotice] = useState<string | null>(null);

  // Bulk Message states
  const [pendingBulkMessages, setPendingBulkMessages] = useState<PendingLeadImport | null>(null);
  const [bulkPhoneColumnKey, setBulkPhoneColumnKey] = useState('');
  const [bulkMessageType, setBulkMessageType] = useState<typeof messageTypes[number]>('text');
  const [bulkMessageContent, setBulkMessageContent] = useState('');
  const [bulkMediaUrl, setBulkMediaUrl] = useState('');
  const [bulkMessageCaption, setBulkMessageCaption] = useState('');
  const [bulkDelayBetweenMessages, setBulkDelayBetweenMessages] = useState(3000);
  const [bulkRandomizeDelay, setBulkRandomizeDelay] = useState(true);
  const [bulkMessages, setBulkMessages] = useState<any[]>([]);
  const [bulkMessageLoading, setBulkMessageLoading] = useState(false);
  const [bulkMessageError, setBulkMessageError] = useState<string | null>(null);
  const [bulkMessageNotice, setBulkMessageNotice] = useState<string | null>(null);
  const [useAi, setUseAi] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('Personalize the message to make it natural and engaging based on recipient details.');

  // Active batch status monitoring
  const [activeBatchId, setActiveBatchId] = useState<string | null>(null);
  const [batchStatus, setBatchStatus] = useState<any | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const { data: groups = [], isLoading: loadingGroups } = useSessionGroupsQuery(
    session,
    recipientType === 'group',
  );

  useEffect(() => {
    if (sessions.length > 0 && !session) {
      setSession(sessions[0].id);
    }
  }, [sessions, session]);

  useEffect(() => {
    if (groups.length > 0 && !selectedGroup) {
      setSelectedGroup(groups[0].id);
    }
    if (recipientType !== 'group') {
      setSelectedGroup('');
    }
  }, [groups, selectedGroup, recipientType]);

  useEffect(() => {
    if (!session) {
      setLeadImports([]);
      return;
    }

    let active = true;
    setLeadImportLoading(true);
    void leadImportApi
      .list(session)
      .then(imports => {
        if (active) setLeadImports(imports);
      })
      .catch(error => {
        if (active) setLeadImportError(error instanceof Error ? error.message : 'Unable to load import history');
      })
      .finally(() => {
        if (active) setLeadImportLoading(false);
      });

    return () => {
      active = false;
    };
  }, [session]);

  const handleSend = async () => {
    const targetId = recipientType === 'group' ? selectedGroup : recipient;
    if (!session || !targetId) return;
    setIsLoading(true);
    setResponse(null);

    try {
      // For a personal recipient, let the engine resolve the number to its canonical chat id rather
      // than hand-building an engine-specific JID here (#265) — also surfaces unregistered numbers.
      let chatId = targetId;
      if (recipientType !== 'group') {
        const resolved = await contactApi.checkNumber(session, targetId.replace(/[^0-9]/g, ''));
        if (!resolved.exists || !resolved.whatsappId) {
          setResponse({
            success: false,
            timestamp: new Date().toISOString(),
            error: t('messageTester.notOnWhatsApp'),
          });
          return;
        }
        chatId = resolved.whatsappId;
      }

      let result;
      if (messageType === 'text') {
        result = await messageApi.sendText(session, chatId, content);
      } else if (messageType === 'image') {
        result = await messageApi.sendImage(session, chatId, mediaUrl, content);
      } else if (messageType === 'video') {
        result = await messageApi.sendVideo(session, chatId, mediaUrl, content);
      } else if (messageType === 'audio') {
        result = await messageApi.sendAudio(session, chatId, mediaUrl);
      } else {
        result = await messageApi.sendDocument(session, chatId, mediaUrl, content);
      }

      setResponse({
        success: !!result.messageId,
        messageId: result.messageId,
        timestamp: result.timestamp ? new Date(result.timestamp * 1000).toISOString() : new Date().toISOString(),
      });
    } catch (err) {
      setResponse({
        success: false,
        timestamp: new Date().toISOString(),
        error: err instanceof Error ? err.message : t('messageTester.sendFailed'),
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleCsvSelection = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setLeadImportError(null);
    setLeadImportNotice(null);
    try {
      const parsed = parseCsv(await file.text());
      if (parsed.rows.length === 0) throw new Error('CSV has no lead rows');
      if (parsed.rows.length > 500) throw new Error('Import up to 500 rows at a time');
      setPendingLeadImport({ sourceName: file.name, headers: parsed.headers, rows: parsed.rows });
      setPhoneColumnKey(inferPhoneColumn(parsed.headers));
    } catch (error) {
      setPendingLeadImport(null);
      setLeadImportError(error instanceof Error ? error.message : 'Unable to read CSV');
    }
  };

  const handleLeadImport = async () => {
    if (!session || !pendingLeadImport || !canWrite) return;

    setLeadImportLoading(true);
    setLeadImportError(null);
    setLeadImportNotice(null);
    try {
      const saved = await leadImportApi.create(session, {
        clientImportKey: createClientImportKey(),
        sourceName: pendingLeadImport.sourceName,
        headers: pendingLeadImport.headers,
        phoneColumnKey: phoneColumnKey || undefined,
        defaultCountryCode: defaultCountryCode || undefined,
        rows: pendingLeadImport.rows.map(fields => ({ fields })),
      });
      setLeadImports(current => [saved, ...current.filter(item => item.id !== saved.id)]);
      setLeadImportNotice(`${saved.newRows} new, ${saved.duplicateRows} duplicate, ${saved.noPhoneRows} without phone`);
      setPendingLeadImport(null);
    } catch (error) {
      setLeadImportError(error instanceof Error ? error.message : 'Unable to save import');
    } finally {
      setLeadImportLoading(false);
    }
  };

  useEffect(() => {
    if (!activeBatchId || !session) return;

    let active = true;
    const poll = async () => {
      try {
        const status = await messageApi.getBatchStatus(session, activeBatchId);
        if (active) {
          setBatchStatus(status);
          
          setBulkMessages(current =>
            current.map(item =>
              item.id === status.batchId
                ? {
                    ...item,
                    sentMessages: status.progress.sent,
                    failedMessages: status.progress.failed,
                  }
                : item
            )
          );

          if (['completed', 'cancelled', 'failed'].includes(status.status)) {
            setActiveBatchId(null);
          }
        }
      } catch (err) {
        console.error('Failed to poll batch status:', err);
      }
    };

    poll();
    const timer = setInterval(poll, 2000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [activeBatchId, session]);

  const handleBulkCsvSelection = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setBulkMessageError(null);
    setBulkMessageNotice(null);
    try {
      const parsed = parseCsv(await file.text());
      if (parsed.rows.length === 0) throw new Error('CSV has no rows');
      if (parsed.rows.length > 500) throw new Error('Send up to 500 messages at a time');
      setPendingBulkMessages({ sourceName: file.name, headers: parsed.headers, rows: parsed.rows });
      setBulkPhoneColumnKey(inferPhoneColumn(parsed.headers));
    } catch (error) {
      setPendingBulkMessages(null);
      setBulkMessageError(error instanceof Error ? error.message : 'Unable to read CSV');
    }
  };

  const handleSendBulk = async () => {
    if (!session || !pendingBulkMessages || !bulkPhoneColumnKey || !canWrite) return;
    setBulkMessageLoading(true);
    setBulkMessageError(null);
    setBulkMessageNotice(null);
    setBatchStatus(null);

    try {
      const skippedNumbers: string[] = [];
      const messagesPayload = pendingBulkMessages.rows
        .map(row => {
          const rawPhone = row[bulkPhoneColumnKey] || '';
          let cleanPhone = rawPhone.replace(/\D/g, '');
          const countryCode = (defaultCountryCode || '').replace(/\D/g, '');
          // Strip a leading international "00" prefix (e.g. 0091...).
          if (cleanPhone.startsWith('00')) cleanPhone = cleanPhone.slice(2);
          // Strip a single leading trunk "0" before a 10-digit national number
          // (common Indian STD-dialing convention, e.g. 09793118512 -> 9793118512),
          // then prepend the country code — this is the fix for numbers that were
          // previously left malformed (11 digits) and rejected by WhatsApp as an
          // invalid chat id.
          if (cleanPhone.length === 11 && cleanPhone.startsWith('0')) {
            cleanPhone = cleanPhone.slice(1);
          }
          if (cleanPhone.length === 10 && countryCode) {
            cleanPhone = `${countryCode}${cleanPhone}`;
          }
          // Reject numbers that are still an implausible length for a WhatsApp JID
          // instead of silently sending a malformed chat id that WhatsApp Web will
          // reject with a cryptic error.
          if (!cleanPhone || cleanPhone.length < 10 || cleanPhone.length > 15) {
            if (rawPhone) skippedNumbers.push(rawPhone);
            return null;
          }
          const chatId = cleanPhone.includes('@') ? cleanPhone : `${cleanPhone}@c.us`;

          const contentPayload: any = {};
          if (bulkMessageType === 'text') {
            contentPayload.text = bulkMessageContent;
          } else {
            const media = { url: bulkMediaUrl };
            if (bulkMessageType === 'image') contentPayload.image = media;
            else if (bulkMessageType === 'video') contentPayload.video = media;
            else if (bulkMessageType === 'audio') contentPayload.audio = media;
            else if (bulkMessageType === 'document') contentPayload.document = media;
            
            if (bulkMessageType !== 'audio' && bulkMessageCaption) {
              contentPayload.caption = bulkMessageCaption;
            }
          }

          return {
            chatId,
            type: bulkMessageType,
            content: contentPayload,
            variables: row,
          };
        })
        .filter((msg): msg is Exclude<typeof msg, null> => msg !== null);

      if (messagesPayload.length === 0) {
        throw new Error('No valid phone numbers found in the selected CSV column');
      }

      const skippedNotice =
        skippedNumbers.length > 0
          ? ` (skipped ${skippedNumbers.length} invalid number(s): ${skippedNumbers.slice(0, 5).join(', ')}${skippedNumbers.length > 5 ? '…' : ''})`
          : '';

      const response = await messageApi.sendBulk(session, {
        messages: messagesPayload,
        options: {
          delayBetweenMessages: bulkDelayBetweenMessages,
          randomizeDelay: bulkRandomizeDelay,
          useAi,
          aiPrompt: useAi ? aiPrompt : undefined,
        },
      });

      setBulkMessageNotice(`Bulk campaign started with batch ID: ${response.batchId}${skippedNotice}`);
      setActiveBatchId(response.batchId);

      const newCampaign = {
        id: response.batchId,
        sourceName: pendingBulkMessages.sourceName,
        createdAt: new Date().toISOString(),
        totalMessages: messagesPayload.length,
        sentMessages: 0,
        failedMessages: 0,
      };
      setBulkMessages(current => [newCampaign, ...current]);

      setPendingBulkMessages(null);
    } catch (err) {
      setBulkMessageError(err instanceof Error ? err.message : 'Failed to launch bulk campaign');
    } finally {
      setBulkMessageLoading(false);
    }
  };

  const handleCancelBatch = async () => {
    if (!session || !activeBatchId) return;
    setCancelling(true);
    try {
      const status = await messageApi.cancelBatch(session, activeBatchId);
      setBatchStatus(status);
      setBulkMessageNotice('Bulk campaign cancelled.');
      setActiveBatchId(null);
    } catch (err) {
      setBulkMessageError(err instanceof Error ? err.message : 'Failed to cancel campaign');
    } finally {
      setCancelling(false);
    }
  };

  if (loadingSessions) {
    return (
      <div
        className="message-tester"
        style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '400px' }}
      >
        <Loader2 className="animate-spin" size={32} />
      </div>
    );
  }

  return (
    <div className="message-tester">
      <PageHeader title={t('messageTester.title')} subtitle={t('messageTester.subtitle')} />

      <div className="tester-panels">
        <div className="compose-panel">
          <h2>{t('messageTester.compose')}</h2>

          <div className="form-group">
            <label>{t('messageTester.session')}</label>
            <select value={session} onChange={e => setSession(e.target.value)}>
              {sessions.length === 0 && <option value="">{t('messageTester.noReadySessions')}</option>}
              {sessions.map(s => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.phone || t('messageTester.sessionOptionPhoneNone')})
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>{t('messageTester.recipientType')}</label>
            <div className="toggle-group">
              <button
                className={recipientType === 'personal' ? 'active' : ''}
                onClick={() => setRecipientType('personal')}
              >
                {t('messageTester.personal')}
              </button>
              <button className={recipientType === 'group' ? 'active' : ''} onClick={() => setRecipientType('group')}>
                {t('messageTester.group')}
              </button>
            </div>
          </div>

          <div className="form-group">
            <label>{recipientType === 'group' ? t('messageTester.selectGroup') : t('messageTester.recipientPhone')}</label>
            {recipientType === 'group' ? (
              <>
                <select
                  value={selectedGroup}
                  onChange={e => setSelectedGroup(e.target.value)}
                  disabled={loadingGroups || groups.length === 0}
                >
                  {loadingGroups && <option value="">{t('messageTester.loadingGroups')}</option>}
                  {!loadingGroups && groups.length === 0 && <option value="">{t('messageTester.noGroupsFound')}</option>}
                  {groups.map(g => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
                <span className="hint">{t('messageTester.selectGroupHint')}</span>
              </>
            ) : (
              <>
                <input
                  type="text"
                  value={recipient}
                  onChange={e => setRecipient(e.target.value)}
                  placeholder="+62812345678"
                />
                <span className="hint">{t('messageTester.phoneHint')}</span>
              </>
            )}
          </div>

          <div className="form-group">
            <label>{t('messageTester.messageType')}</label>
            <div className="toggle-group">
              {messageTypes.map(type => (
                <button
                  key={type}
                  className={messageType === type ? 'active' : ''}
                  onClick={() => setMessageType(type)}
                >
                  {t(`messageTester.types.${type}`)}
                </button>
              ))}
            </div>
          </div>

          {messageType === 'text' ? (
            <div className="form-group">
              <label>{t('messageTester.messageContent')}</label>
              <textarea
                value={content}
                onChange={e => setContent(e.target.value)}
                placeholder={t('messageTester.messagePlaceholder')}
                rows={5}
              />
            </div>
          ) : (
            <>
              <div className="form-group">
                <label>{t('messageTester.mediaUrl')}</label>
                <input
                  type="text"
                  value={mediaUrl}
                  onChange={e => setMediaUrl(e.target.value)}
                  placeholder="https://example.com/file.jpg"
                />
              </div>
              {messageType !== 'audio' && (
                <div className="form-group">
                  <label>
                    {messageType === 'document' ? t('messageTester.filename') : t('messageTester.caption')} ({t('common.optional')})
                  </label>
                  <input
                    type="text"
                    value={content}
                    onChange={e => setContent(e.target.value)}
                    placeholder={messageType === 'document' ? t('messageTester.filenamePlaceholder') : t('messageTester.captionPlaceholder')}
                  />
                </div>
              )}
            </>
          )}

          <button
            className="send-btn"
            onClick={handleSend}
            disabled={!canWrite || isLoading || !session || (recipientType === 'group' ? !selectedGroup : !recipient)}
          >
            {isLoading ? <Loader2 className="animate-spin" size={18} /> : <Send size={18} />}
            {isLoading ? t('messageTester.sending') : canWrite ? t('messageTester.send') : t('messageTester.viewOnly')}
          </button>
        </div>

        <div className="response-panel">
          <h2>{t('messageTester.responseTitle')}</h2>

          {response ? (
            <>
              <div className={`response-status ${response.success ? 'success' : 'error'}`}>
                {response.success ? (
                  <>
                    <CheckCircle size={20} />
                    <span>{t('messageTester.successLabel')}</span>
                  </>
                ) : (
                  <>
                    <XCircle size={20} />
                    <span>{t('messageTester.failedLabel')}</span>
                  </>
                )}
              </div>

              <div className="response-details">
                <div className="detail-row">
                  <span className="detail-label">{t('messageTester.response.timestamp')}</span>
                  <span className="detail-value">{response.timestamp}</span>
                </div>
                {response.messageId && (
                  <div className="detail-row">
                    <span className="detail-label">{t('messageTester.response.messageId')}</span>
                    <span className="detail-value mono">{response.messageId}</span>
                  </div>
                )}
                {response.error && (
                  <div className="detail-row">
                    <span className="detail-label">{t('messageTester.response.error')}</span>
                    <span className="detail-value" style={{ color: '#DC2626' }}>
                      {response.error}
                    </span>
                  </div>
                )}
              </div>

              <div className="response-json">
                <pre>{JSON.stringify(response, null, 2)}</pre>
              </div>
            </>
          ) : (
            <div className="response-empty">
              <p>{t('messageTester.responseEmpty')}</p>
            </div>
          )}
        </div>
      </div>

      <section className="lead-import-section" aria-labelledby="lead-import-title">
        <div className="lead-import-heading">
          <div>
            <h2 id="lead-import-title">Lead Imports</h2>
            <span>CSV import log</span>
          </div>
          <label className={`csv-import-button ${!canWrite || !session ? 'is-disabled' : ''}`}>
            <Upload size={16} />
            <span>Choose CSV</span>
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={handleCsvSelection}
              disabled={!canWrite || !session || leadImportLoading}
            />
          </label>
        </div>

        {leadImportError && <div className="lead-import-alert error">{leadImportError}</div>}
        {leadImportNotice && <div className="lead-import-alert success">{leadImportNotice}</div>}

        <div className="lead-import-grid">
          <div className="lead-import-workspace">
            {pendingLeadImport ? (
              <>
                <div className="csv-file-summary">
                  <FileSpreadsheet size={22} />
                  <div>
                    <strong>{pendingLeadImport.sourceName}</strong>
                    <span>{pendingLeadImport.rows.length} rows · {pendingLeadImport.headers.length} columns</span>
                  </div>
                </div>

                <div className="lead-import-controls">
                  <div className="form-group">
                    <label>Phone column</label>
                    <select value={phoneColumnKey} onChange={event => setPhoneColumnKey(event.target.value)}>
                      <option value="">No phone column selected</option>
                      {pendingLeadImport.headers.map(header => (
                        <option key={header} value={header}>
                          {header}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group country-code-input">
                    <label>Default country code</label>
                    <input
                      value={defaultCountryCode}
                      onChange={event => setDefaultCountryCode(event.target.value.replace(/\D/g, '').slice(0, 4))}
                      inputMode="numeric"
                      placeholder="91"
                    />
                  </div>
                </div>

                <div className="csv-header-list" title={pendingLeadImport.headers.join(', ')}>
                  {pendingLeadImport.headers.slice(0, 12).map(header => (
                    <span key={header}>{header}</span>
                  ))}
                  {pendingLeadImport.headers.length > 12 && <span>+{pendingLeadImport.headers.length - 12}</span>}
                </div>

                <button className="lead-import-save" onClick={handleLeadImport} disabled={!canWrite || !session || leadImportLoading}>
                  {leadImportLoading ? <Loader2 className="animate-spin" size={17} /> : <Upload size={17} />}
                  Save Import
                </button>
              </>
            ) : (
              <div className="lead-import-empty">Choose a CSV to prepare an import.</div>
            )}
          </div>

          <div className="lead-import-history">
            <div className="lead-import-history-title">
              <h3>Recent Imports</h3>
              {leadImportLoading && !pendingLeadImport && <Loader2 className="animate-spin" size={16} />}
            </div>
            {leadImports.length === 0 ? (
              <div className="lead-import-empty">No CSV imports yet.</div>
            ) : (
              <div className="lead-import-list">
                {leadImports.map(item => (
                  <div className="lead-import-log" key={item.id}>
                    <div>
                      <strong>{item.sourceName || 'CSV import'}</strong>
                      <span>{new Date(item.createdAt).toLocaleString()}</span>
                    </div>
                    <div className="lead-import-counts">
                      <span>{item.totalRows} rows</span>
                      <span>{item.newRows} new</span>
                      <span>{item.duplicateRows} duplicate</span>
                      <span>{item.noPhoneRows} no phone</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="bulk-message-section lead-import-section" aria-labelledby="bulk-message-title">
        <div className="bulk-message-heading lead-import-heading">
          <div>
            <h2 id="bulk-message-title">Bulk Messages</h2>
            <span>Send messages to multiple contacts (requires CSV with phone numbers)</span>
          </div>
          <label className={`csv-import-button ${!canWrite || !session ? 'is-disabled' : ''}`}>
            <Upload size={16} />
            <span>Choose CSV</span>
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={handleBulkCsvSelection}
              disabled={!canWrite || !session || bulkMessageLoading}
            />
          </label>
        </div>

        {bulkMessageError && <div className="lead-import-alert error">{bulkMessageError}</div>}
        {bulkMessageNotice && <div className="lead-import-alert success">{bulkMessageNotice}</div>}

        <div className="lead-import-grid">
          <div className="lead-import-workspace">
            {pendingBulkMessages ? (
              <>
                <div className="csv-file-summary">
                  <FileSpreadsheet size={22} />
                  <div>
                    <strong>{pendingBulkMessages.sourceName}</strong>
                    <span>{pendingBulkMessages.rows.length} rows · {pendingBulkMessages.headers.length} columns</span>
                  </div>
                </div>

                <div className="lead-import-controls bulk-controls-grid">
                  <div className="form-group">
                    <label>Phone column</label>
                    <select value={bulkPhoneColumnKey} onChange={event => setBulkPhoneColumnKey(event.target.value)}>
                      <option value="">No phone column selected</option>
                      {pendingBulkMessages.headers.map(header => (
                        <option key={header} value={header}>
                          {header}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Message type</label>
                    <select value={bulkMessageType} onChange={event => setBulkMessageType(event.target.value as any)}>
                      <option value="text">Text</option>
                      <option value="image">Image</option>
                      <option value="video">Video</option>
                      <option value="audio">Audio</option>
                      <option value="document">Document</option>
                    </select>
                  </div>
                </div>

                <div className="bulk-campaign-form">
                  {bulkMessageType === 'text' ? (
                    <div className="form-group">
                      <label>Message Template (supports variables like {"{{Name}}"} from CSV)</label>
                      <textarea
                        value={bulkMessageContent}
                        onChange={e => setBulkMessageContent(e.target.value)}
                        placeholder="Hello {{Name}}, welcome to {{Company}}!"
                        rows={4}
                      />
                    </div>
                  ) : (
                    <>
                      <div className="form-group">
                        <label>Media URL</label>
                        <input
                          type="text"
                          value={bulkMediaUrl}
                          onChange={e => setBulkMediaUrl(e.target.value)}
                          placeholder="https://example.com/file.jpg"
                        />
                      </div>
                      {bulkMessageType !== 'audio' && (
                        <div className="form-group">
                          <label>Caption Template</label>
                          <input
                            type="text"
                            value={bulkMessageCaption}
                            onChange={e => setBulkMessageCaption(e.target.value)}
                            placeholder="Hello {{Name}}, check this out!"
                          />
                        </div>
                      )}
                    </>
                  )}

                  {/* Puter AI Toggle */}
                  <div className="form-group bulk-checkbox-row">
                    <input
                      type="checkbox"
                      id="use-ai-bulk"
                      checked={useAi}
                      onChange={e => setUseAi(e.target.checked)}
                    />
                    <label htmlFor="use-ai-bulk">
                      Enable Puter AI Personalization (Fallback to template on failure)
                    </label>
                  </div>

                  {useAi && (
                    <div className="form-group">
                      <label>AI Instructions / Prompt</label>
                      <textarea
                        value={aiPrompt}
                        onChange={e => setAiPrompt(e.target.value)}
                        placeholder="Instructions to customize the template text..."
                        rows={2}
                      />
                    </div>
                  )}

                  {/* Delay & Randomize */}
                  <div className="bulk-delay-row">
                    <div className="form-group" style={{ flex: 1 }}>
                      <label>Delay (ms)</label>
                      <input
                        type="number"
                        value={bulkDelayBetweenMessages}
                        onChange={e => setBulkDelayBetweenMessages(parseInt(e.target.value) || 1000)}
                        min={1000}
                      />
                    </div>
                    <div className="form-group bulk-checkbox-row bulk-randomize">
                      <input
                        type="checkbox"
                        id="bulk-randomize-delay"
                        checked={bulkRandomizeDelay}
                        onChange={e => setBulkRandomizeDelay(e.target.checked)}
                      />
                      <label htmlFor="bulk-randomize-delay">
                        Randomize
                      </label>
                    </div>
                  </div>

                  <button
                    className="send-btn"
                    onClick={handleSendBulk}
                    disabled={!canWrite || !session || !bulkPhoneColumnKey || bulkMessageLoading}
                  >
                    {bulkMessageLoading ? <Loader2 className="animate-spin" size={17} /> : <Send size={17} />}
                    {bulkMessageLoading ? 'Sending Bulk...' : 'Send Bulk Messages'}
                  </button>
                </div>
              </>
            ) : (
              <div className="lead-import-empty bulk-empty-with-status">
                <span>Choose a CSV to prepare bulk messages.</span>
                {batchStatus && (
                  <div className="batch-status-panel">
                    <div className="batch-status-header">
                      <span className="batch-status-title">Active Campaign Progress ({batchStatus.batchId})</span>
                      <div className="batch-status-actions">
                        <span className={`status-badge status-badge--${batchStatus.status}`}>{batchStatus.status}</span>
                        {['pending', 'processing'].includes(batchStatus.status) && (
                          <button className="cancel-batch-btn" onClick={handleCancelBatch} disabled={cancelling}>
                            {cancelling ? <Loader2 className="animate-spin" size={14} /> : null}
                            Cancel
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="batch-progress-bar">
                      <div
                        className="batch-progress-fill"
                        style={{
                          width: `${((batchStatus.progress.sent + batchStatus.progress.failed) / (batchStatus.progress.total || 1)) * 100}%`,
                        }}
                      />
                    </div>

                    <div className="batch-progress-counts">
                      <span>Total: {batchStatus.progress.total}</span>
                      <span className="count-sent">Sent: {batchStatus.progress.sent}</span>
                      <span className="count-failed">Failed: {batchStatus.progress.failed}</span>
                      <span className="count-pending">Pending: {batchStatus.progress.pending}</span>
                    </div>

                    <div className="batch-results-list">
                      {batchStatus.results?.slice(-5).reverse().map((res: any, idx: number) => (
                        <div className="batch-result-row" key={idx}>
                          <span className="mono">{res.chatId}</span>
                          <span className={`batch-result-status batch-result-status--${res.status}`}>
                            {res.status === 'sent' ? 'Sent' : res.status === 'failed' ? `Failed: ${res.error?.message || 'Error'}` : 'Pending'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="lead-import-history">
            <div className="lead-import-history-title">
              <h3>Recent Bulk Messages</h3>
              {bulkMessageLoading && !pendingBulkMessages && <Loader2 className="animate-spin" size={16} />}
            </div>
            {bulkMessages.length === 0 ? (
              <div className="lead-import-empty">No bulk messages sent yet.</div>
            ) : (
              <div className="lead-import-list">
                {bulkMessages.map(item => (
                  <div className="lead-import-log" key={item.id}>
                    <div>
                      <strong>{item.sourceName || 'Bulk message'}</strong>
                      <span>{new Date(item.createdAt).toLocaleString()}</span>
                    </div>
                    <div className="lead-import-counts">
                      <span>{item.totalMessages} messages</span>
                      <span>{item.sentMessages} sent</span>
                      <span>{item.failedMessages} failed</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
