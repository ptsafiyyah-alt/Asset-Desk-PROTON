import React, { useEffect, useRef, useState } from 'react';
import { CustodianFormData, FormFieldKey, formatDisplayDate } from '../types/form';

interface DocumentPreviewProps {
  data: CustodianFormData;
  activeField?: FormFieldKey | null;
  onSelectField?: (field: FormFieldKey) => void;
  zoomMode: 'fit' | 'actual';
}

const SHEET_WIDTH = 595.25;
const SHEET_HEIGHT = 842;

export function DocumentPreview({
  data,
  activeField = null,
  onSelectField,
  zoomMode,
}: DocumentPreviewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(1);
  const [logoError, setLogoError] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateScale = () => {
      if (zoomMode === 'actual') {
        setScale(1);
        return;
      }
      const availableWidth = el.clientWidth - 32;
      if (availableWidth <= 0) return;
      const computed = Math.min(1.08, Math.max(0.45, availableWidth / SHEET_WIDTH));
      setScale(computed);
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    return () => observer.disconnect();
  }, [zoomMode]);

  const interactive = Boolean(onSelectField);

  const cellHighlight = (field: FormFieldKey) => {
    if (!interactive) return '';
    return activeField === field
      ? 'bg-red-50/90 ring-1 ring-inset ring-red-700/70'
      : 'hover:bg-slate-100/80';
  };

  const renderValueCell = (
    field: FormFieldKey,
    value: string,
    placeholder?: string,
    bold?: boolean
  ) => (
    <td
      onClick={interactive ? () => onSelectField?.(field) : undefined}
      title={interactive ? 'Click to edit this field' : undefined}
      className={`border border-black px-[5px] py-[1.5px] text-[9.5px] leading-[12px] ${
        interactive ? 'cursor-pointer transition-colors' : ''
      } align-middle overflow-hidden whitespace-nowrap text-ellipsis max-w-0 ${cellHighlight(
        field
      )} ${bold ? 'font-bold text-black' : 'font-normal text-[#141923]'}`}
    >
      {value ? (
        value
      ) : placeholder ? (
        <span className="text-black font-normal">{placeholder}</span>
      ) : (
        <span className="opacity-0 select-none">.</span>
      )}
    </td>
  );

  const scaledWidth = SHEET_WIDTH * scale;
  const scaledHeight = SHEET_HEIGHT * scale;

  return (
    <div
      ref={containerRef}
      className="w-full h-full overflow-auto flex justify-center py-5 px-4"
    >
      <div
        style={{
          width: `${scaledWidth}px`,
          height: `${scaledHeight}px`,
        }}
        className="relative shrink-0"
      >
        {/* Exact A4 Sheet mirroring Page 1 of custodian_form_for_PDA__1__6c411670.pdf */}
        <div
          style={{
            width: `${SHEET_WIDTH}px`,
            height: `${SHEET_HEIGHT}px`,
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
            fontFamily: 'Calibri, "Segoe UI", Arial, Helvetica, sans-serif',
          }}
          className="print-only-sheet bg-white text-black shadow-[0_10px_30px_rgba(17,19,23,0.12)] ring-1 ring-black/10 relative select-none"
        >
          {/* PROTON Logo top right — exact PDF coordinates (x=452.15, top=36.85, w=71.15, h=63.85) */}
          <div
            style={{
              position: 'absolute',
              left: '452px',
              top: '37px',
              width: '71px',
              height: '64px',
            }}
            className="flex items-center justify-center"
          >
            {!logoError ? (
              <img
                src="/assets/proton-logo.jpg"
                alt="PROTON Holdings Berhad"
                referrerPolicy="no-referrer"
                onError={() => setLogoError(true)}
                className="w-full h-full object-contain"
              />
            ) : (
              <div className="text-[10px] font-bold tracking-wider text-slate-700 text-center">
                PROTON
              </div>
            )}
          </div>

          {/* Main content column matching PDF margins (left=72pt, right=41pt/72pt) */}
          <div
            style={{
              paddingTop: '104px',
              paddingLeft: '72px',
              paddingRight: '41px',
            }}
          >
            {/* Header */}
            <div className="text-[13px] font-bold leading-[15px] tracking-[-0.01em] text-black">
              PROTON Holdings Berhad
            </div>
            <div className="text-[8.5px] leading-[11px] text-black mt-[1px]">
              (Company No: 623177-A)
            </div>

            <div className="text-center mt-[6px] pr-[31px]">
              <span className="text-[10.5px] font-bold underline underline-offset-[2px] tracking-[0.01em]">
                CUSTODIAN OF COMPANY ASSET
              </span>
            </div>

            <p className="text-[10px] leading-[13.5px] mt-[15px] mb-[11px] text-black">
              Kindly fill in the necessary spaces as provide before taking delivery of asset.
            </p>

            {/* 9-Row Asset Particulars Table — exact column widths from PDF (84.8 / 177.3 / 92.3 / 127.6 = 482pt) */}
            <table
              className="border-collapse table-fixed"
              style={{ width: '482px' }}
            >
              <colgroup>
                <col style={{ width: '85px' }} />
                <col style={{ width: '177px' }} />
                <col style={{ width: '92px' }} />
                <col style={{ width: '128px' }} />
              </colgroup>
              <tbody>
                <tr className="h-[14.2px]">
                  <td className="border border-black px-[5px] py-[1.5px] text-[9.5px] font-bold leading-[12px]">
                    Mac Address
                  </td>
                  {renderValueCell('macAddress', data.macAddress)}
                  <td className="border border-black px-[5px] py-[1.5px] text-[9.5px] font-bold leading-[12px]">
                    PDA Name
                  </td>
                  {renderValueCell('pdaName', data.pdaName)}
                </tr>

                <tr className="h-[14.2px]">
                  <td className="border border-black px-[5px] py-[1.5px] text-[9.5px] font-bold leading-[12px]">
                    Name
                  </td>
                  {renderValueCell('name', data.name)}
                  <td className="border border-black px-[5px] py-[1.5px] text-[9.5px] font-bold leading-[12px]">
                    Staff No
                  </td>
                  {renderValueCell('staffNo', data.staffNo)}
                </tr>

                <tr className="h-[14.2px]">
                  <td className="border border-black px-[5px] py-[1.5px] text-[9.5px] font-bold leading-[12px]">
                    Department
                  </td>
                  {renderValueCell('department', data.department)}
                  <td className="border border-black px-[5px] py-[1.5px] text-[9.5px] font-bold leading-[12px]">
                    Cost Center
                  </td>
                  {renderValueCell('costCenter', data.costCenter)}
                </tr>

                <tr className="h-[14.2px]">
                  <td className="border border-black px-[5px] py-[1.5px] text-[9.5px] font-bold leading-[12px]">
                    Section
                  </td>
                  {renderValueCell('section', data.section)}
                  <td className="border border-black px-[5px] py-[1.5px] text-[9.5px] font-bold leading-[12px]">
                    Contact No*
                  </td>
                  {renderValueCell('contactNo', data.contactNo)}
                </tr>

                <tr className="h-[14.2px]">
                  <td className="border border-black px-[5px] py-[1.5px] text-[9.5px] font-bold leading-[12px]">
                    Asset Desc
                  </td>
                  {renderValueCell('assetDesc', data.assetDesc)}
                  <td className="border border-black px-[5px] py-[1.5px] text-[9.5px] font-bold leading-[12px]">
                    Suppliers
                  </td>
                  {renderValueCell('suppliers', data.suppliers)}
                </tr>

                <tr className="h-[14.2px]">
                  <td className="border border-black px-[5px] py-[1.5px] text-[9.5px] font-bold leading-[12px]">
                    Model *
                  </td>
                  {renderValueCell('model', data.model)}
                  <td className="border border-black px-[5px] py-[1.5px] text-[9.5px] font-bold leading-[12px]">
                    Issued Date *
                  </td>
                  {renderValueCell('issuedDate', formatDisplayDate(data.issuedDate))}
                </tr>

                <tr className="h-[14.2px]">
                  <td className="border border-black px-[5px] py-[1.5px] text-[9.5px] font-bold leading-[12px]">
                    Serial No*
                  </td>
                  {renderValueCell('serialNo', data.serialNo)}
                  <td className="border border-black px-[5px] py-[1.5px] text-[9.5px] font-bold leading-[12px]">
                    Accessories
                  </td>
                  {renderValueCell('accessories', data.accessories)}
                </tr>

                <tr className="h-[14.2px]">
                  <td className="border border-black px-[5px] py-[1.5px] text-[9.5px] font-bold leading-[12px]">
                    Collector Name
                  </td>
                  {renderValueCell('collectorName', data.collectorName)}
                  <td className="border border-black px-[5px] py-[1.5px] text-[9.5px] font-bold leading-[12px]">
                    Status Items
                  </td>
                  {renderValueCell(
                    'statusItem',
                    data.statusItem,
                    'New/Loan/Replace',
                    Boolean(data.statusItem)
                  )}
                </tr>

                <tr className="h-[14.2px]">
                  <td className="border border-black px-[5px] py-[1.5px] text-[9.5px] font-bold leading-[12px]">
                    User ID
                  </td>
                  {renderValueCell('userId', data.userId)}
                  <td className="border border-black px-[5px] py-[1.5px] text-[9.5px] font-bold leading-[12px]">
                    Remark
                  </td>
                  {renderValueCell('remark', data.remark)}
                </tr>
              </tbody>
            </table>

            {/* Custody Declaration Prose */}
            <div className="mt-[15px] pr-[31px] text-[10px] leading-[14.4px] text-black">
              <p>
                I will take full responsibility in ensuring that the above-mentioned asset under mu
                custody is
              </p>

              <ol className="list-decimal pl-[34px] mt-[13px] space-y-[0.5px]">
                <li className="pl-[4px]">Being kept in good working condition at all times.</li>
                <li className="pl-[4px]">Being protected against damage or theft</li>
                <li className="pl-[4px]">
                  Not modified or upgraded without going through the Controlling Department
                </li>
              </ol>

              <p className="mt-[13px]">
                If the asset is used by my department, I will inform my subordinates of the
                responsibilities above. In the event that the asset is lost or damage due to my
                negligence, I will undertake to pay the company for all the losses. I hereby
                authorize the company to deduct my salary, benefit and/or allowances towards full
                recovery of loss or damage.
              </p>

              <div className="mt-[2px]">
                <div className="font-bold underline underline-offset-[1.5px]">NOTE:</div>
                <ol className="list-decimal pl-[34px] mt-[1px] space-y-[0.5px]">
                  <li className="pl-[4px]">
                    The Controlling Department is responsible to fill in this form
                  </li>
                  <li className="pl-[4px]">
                    The Custodian must check and ensure all the particulars and recorded correctly
                    before signing this form
                  </li>
                  <li className="pl-[4px]">
                    Completed form is to be submitted to Capex Control Section-Finance Department.
                  </li>
                  <li className="pl-[4px]">
                    On the return of this asset, Form Asset Return should be completed and submitted
                    to Controlling Department which will then redirect the form to Finance/GICT
                    Department
                  </li>
                </ol>
              </div>
            </div>

            {/* Approval Table 1: CUSTODIAN | CERTIFIED BY (Senior Manager) — width 451pt */}
            <table
              className="border-collapse table-fixed mt-[6px]"
              style={{ width: '451px' }}
            >
              <colgroup>
                <col style={{ width: '225.5px' }} />
                <col style={{ width: '225.5px' }} />
              </colgroup>
              <tbody>
                <tr className="h-[14px]">
                  <td className="border border-black text-center text-[9.5px] font-bold py-[1px]">
                    CUSTODIAN
                  </td>
                  <td className="border border-black text-center text-[9.5px] font-bold py-[1px]">
                    CERTIFIED BY (Senior Manager)
                  </td>
                </tr>
                <tr className="h-[54px]">
                  <td
                    onClick={interactive ? () => onSelectField?.('custodianSignature') : undefined}
                    className={`border border-black align-middle text-center p-1 ${
                      interactive ? 'cursor-pointer transition-colors' : ''
                    } ${cellHighlight('custodianSignature')}`}
                  >
                    {data.custodianSignature && (
                      <img
                        src={data.custodianSignature}
                        alt="Custodian signature"
                        className="max-h-[46px] max-w-[210px] mx-auto object-contain"
                      />
                    )}
                  </td>
                  <td
                    onClick={interactive ? () => onSelectField?.('certifiedBySignature') : undefined}
                    className={`border border-black align-middle text-center p-1 ${
                      interactive ? 'cursor-pointer transition-colors' : ''
                    } ${cellHighlight('certifiedBySignature')}`}
                  >
                    {data.certifiedBySignature && (
                      <img
                        src={data.certifiedBySignature}
                        alt="Senior Manager signature"
                        className="max-h-[46px] max-w-[210px] mx-auto object-contain"
                      />
                    )}
                  </td>
                </tr>
                <tr className="h-[14px]">
                  <td
                    onClick={interactive ? () => onSelectField?.('custodianSignName') : undefined}
                    className={`border border-black px-[5px] py-[1px] text-[9.5px] whitespace-nowrap overflow-hidden text-ellipsis max-w-0 ${
                      interactive ? 'cursor-pointer transition-colors' : ''
                    } ${cellHighlight('custodianSignName')}`}
                  >
                    <span className="mr-1.5">Name :</span>
                    <span>{data.custodianSignName}</span>
                  </td>
                  <td
                    onClick={interactive ? () => onSelectField?.('certifiedByName') : undefined}
                    className={`border border-black px-[5px] py-[1px] text-[9.5px] whitespace-nowrap overflow-hidden text-ellipsis max-w-0 ${
                      interactive ? 'cursor-pointer transition-colors' : ''
                    } ${cellHighlight('certifiedByName')}`}
                  >
                    <span className="mr-1.5">Name:</span>
                    <span>{data.certifiedByName}</span>
                  </td>
                </tr>
                <tr className="h-[14px]">
                  <td
                    onClick={interactive ? () => onSelectField?.('custodianSignDate') : undefined}
                    className={`border border-black px-[5px] py-[1px] text-[9.5px] whitespace-nowrap overflow-hidden text-ellipsis max-w-0 ${
                      interactive ? 'cursor-pointer transition-colors' : ''
                    } ${cellHighlight('custodianSignDate')}`}
                  >
                    <span className="mr-2">Date :</span>
                    <span className="tabular-nums">
                      {formatDisplayDate(data.custodianSignDate)}
                    </span>
                  </td>
                  <td
                    onClick={interactive ? () => onSelectField?.('certifiedByDate') : undefined}
                    className={`border border-black px-[5px] py-[1px] text-[9.5px] whitespace-nowrap overflow-hidden text-ellipsis max-w-0 ${
                      interactive ? 'cursor-pointer transition-colors' : ''
                    } ${cellHighlight('certifiedByDate')}`}
                  >
                    <span className="mr-2">Date :</span>
                    <span className="tabular-nums">
                      {formatDisplayDate(data.certifiedByDate)}
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>

            {/* GICT APPROVAL Heading */}
            <div
              style={{ width: '451px' }}
              className="text-center text-[9.5px] font-bold italic leading-[12px] mt-[3px] mb-[2px]"
            >
              GICT APPROVAL
            </div>

            {/* Approval Table 2: ISSUED BY | APPROVED BY — width 451pt */}
            <table
              className="border-collapse table-fixed"
              style={{ width: '451px' }}
            >
              <colgroup>
                <col style={{ width: '225.5px' }} />
                <col style={{ width: '225.5px' }} />
              </colgroup>
              <tbody>
                <tr className="h-[14px]">
                  <td className="border border-black text-center text-[9.5px] font-bold py-[1px]">
                    ISSUED BY
                  </td>
                  <td className="border border-black text-center text-[9.5px] font-bold py-[1px]">
                    APPROVED BY
                  </td>
                </tr>
                <tr className="h-[41px]">
                  <td
                    onClick={interactive ? () => onSelectField?.('issuedBySignature') : undefined}
                    className={`border border-black align-middle text-center p-1 ${
                      interactive ? 'cursor-pointer transition-colors' : ''
                    } ${cellHighlight('issuedBySignature')}`}
                  >
                    {data.issuedBySignature && (
                      <img
                        src={data.issuedBySignature}
                        alt="Issued by signature"
                        className="max-h-[34px] max-w-[210px] mx-auto object-contain"
                      />
                    )}
                  </td>
                  <td
                    onClick={interactive ? () => onSelectField?.('approvedBySignature') : undefined}
                    className={`border border-black align-middle text-center p-1 ${
                      interactive ? 'cursor-pointer transition-colors' : ''
                    } ${cellHighlight('approvedBySignature')}`}
                  >
                    {data.approvedBySignature && (
                      <img
                        src={data.approvedBySignature}
                        alt="Approved by signature"
                        className="max-h-[34px] max-w-[210px] mx-auto object-contain"
                      />
                    )}
                  </td>
                </tr>
                <tr className="h-[14px]">
                  <td
                    onClick={interactive ? () => onSelectField?.('issuedByName') : undefined}
                    className={`border border-black px-[5px] py-[1px] text-[9.5px] whitespace-nowrap overflow-hidden text-ellipsis max-w-0 ${
                      interactive ? 'cursor-pointer transition-colors' : ''
                    } ${cellHighlight('issuedByName')}`}
                  >
                    <span className="mr-1.5">Name :</span>
                    <span>{data.issuedByName}</span>
                  </td>
                  <td
                    onClick={interactive ? () => onSelectField?.('approvedByName') : undefined}
                    className={`border border-black px-[5px] py-[1px] text-[9.5px] whitespace-nowrap overflow-hidden text-ellipsis max-w-0 ${
                      interactive ? 'cursor-pointer transition-colors' : ''
                    } ${cellHighlight('approvedByName')}`}
                  >
                    <span className="mr-1.5">Name :</span>
                    <span>{data.approvedByName}</span>
                  </td>
                </tr>
                <tr className="h-[14px]">
                  <td
                    onClick={interactive ? () => onSelectField?.('issuedByDate') : undefined}
                    className={`border border-black px-[5px] py-[1px] text-[9.5px] whitespace-nowrap overflow-hidden text-ellipsis max-w-0 ${
                      interactive ? 'cursor-pointer transition-colors' : ''
                    } ${cellHighlight('issuedByDate')}`}
                  >
                    <span className="mr-2">Date :</span>
                    <span className="tabular-nums">
                      {formatDisplayDate(data.issuedByDate)}
                    </span>
                  </td>
                  <td
                    onClick={interactive ? () => onSelectField?.('approvedByDate') : undefined}
                    className={`border border-black px-[5px] py-[1px] text-[9.5px] whitespace-nowrap overflow-hidden text-ellipsis max-w-0 ${
                      interactive ? 'cursor-pointer transition-colors' : ''
                    } ${cellHighlight('approvedByDate')}`}
                  >
                    <span className="mr-2">Date :</span>
                    <span className="tabular-nums">
                      {formatDisplayDate(data.approvedByDate)}
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
