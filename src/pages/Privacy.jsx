import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield } from 'lucide-react';
import { Screen } from '../components/Screen';
import { PageHeader } from '../components/tg/PageHeader';
import { goBack } from '../lib/nav';

const SECTIONS = [
  {
    num: 1,
    title: 'Общие положения',
    body: (
      <>
        <p>
          1.1. Настоящая Политика конфиденциальности (далее — «Политика») регулирует порядок
          обработки и защиты информации, которую Пользователь передаёт при использовании
          сервиса Fly ESIM (далее — «Сервис»).
        </p>
        <p>
          1.2. Используя Сервис, Пользователь подтверждает своё согласие с условиями Политики.
          Если Пользователь не согласен с условиями — он обязан прекратить использование Сервиса.
        </p>
      </>
    ),
  },
  {
    num: 2,
    title: 'Сбор информации',
    body: (
      <>
        <p>2.1. Сервис может собирать следующие типы данных:</p>
        <ul>
          <li>идентификаторы аккаунта (логин, ID, никнейм и т.п.);</li>
          <li>техническую информацию (IP-адрес, данные о браузере, устройстве и операционной системе);</li>
          <li>историю взаимодействий с Сервисом.</li>
        </ul>
        <p>
          2.2. Сервис не требует от Пользователя предоставления паспортных данных, документов,
          фотографий или другой личной информации, кроме минимально необходимой для работы.
        </p>
      </>
    ),
  },
  {
    num: 3,
    title: 'Использование информации',
    body: (
      <>
        <p>3.1. Сервис может использовать полученную информацию исключительно для:</p>
        <ul>
          <li>обеспечения работы функционала;</li>
          <li>связи с Пользователем (в том числе для уведомлений и поддержки);</li>
          <li>анализа и улучшения работы Сервиса.</li>
        </ul>
      </>
    ),
  },
  {
    num: 4,
    title: 'Передача информации третьим лицам',
    body: (
      <>
        <p>4.1. Администрация не передаёт полученные данные третьим лицам, за исключением случаев:</p>
        <ul>
          <li>если это требуется по закону;</li>
          <li>если это необходимо для исполнения обязательств перед Пользователем (например, при работе с платёжными системами);</li>
          <li>если Пользователь сам дал на это согласие.</li>
        </ul>
      </>
    ),
  },
  {
    num: 5,
    title: 'Хранение и защита данных',
    body: (
      <>
        <p>
          5.1. Данные хранятся в течение срока, необходимого для достижения целей обработки.
        </p>
        <p>
          5.2. Администрация принимает разумные меры для защиты данных, но не гарантирует
          абсолютную безопасность информации при передаче через интернет.
        </p>
      </>
    ),
  },
  {
    num: 6,
    title: 'Отказ от ответственности',
    body: (
      <>
        <p>
          6.1. Пользователь понимает и соглашается, что передача информации через интернет
          всегда сопряжена с рисками.
        </p>
        <p>
          6.2. Администрация не несёт ответственности за утрату, кражу или раскрытие данных,
          если это произошло по вине третьих лиц или самого Пользователя.
        </p>
      </>
    ),
  },
  {
    num: 7,
    title: 'Изменения в Политике',
    body: (
      <>
        <p>
          7.1. Администрация вправе изменять условия Политики без предварительного уведомления.
        </p>
        <p>
          7.2. Продолжение использования Сервиса после внесения изменений означает согласие
          Пользователя с новой редакцией Политики.
        </p>
      </>
    ),
  },
];

function Privacy() {
  const navigate = useNavigate();

  const scrollTo = (num) => {
    const el = document.getElementById(`privacy-section-${num}`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <Screen contentClassName="pb-scroll-screen">
      <PageHeader onBack={() => goBack(navigate)} />

      <div className="px-safe pt-2 pb-8">
        {/* Title block */}
        <div className="flex items-center gap-3">
          <span className="shrink-0 w-11 h-11 rounded-xl bg-violet/10 text-violet grid place-items-center">
            <Shield size={20} strokeWidth={2} />
          </span>
          <div className="min-w-0">
            <h1 className="text-[22px] font-bold text-ink tracking-tight leading-tight">
              Политика конфиденциальности
            </h1>
            <p className="text-[12px] text-ink-soft mt-0.5">Fly ESIM</p>
          </div>
        </div>

        {/* Summary card */}
        <div className="mt-5 rounded-xl bg-bg-card p-4 border border-line-card relative overflow-hidden">
          <span
            aria-hidden
            className="absolute left-0 top-0 bottom-0 w-[3px] bg-violet rounded-l-xl"
          />
          <p className="text-[13px] text-ink-muted leading-relaxed">
            Политика конфиденциальности регулирует сбор, использование и защиту информации
            пользователей сервиса. Собираются идентификаторы аккаунта, техническая информация
            и история взаимодействий. Данные используются для обеспечения работы сервиса, связи
            с пользователем и анализа. Передача информации третьим лицам возможна только в
            законодательно установленных случаях или с согласия пользователя. Хранение данных
            осуществляется в течение необходимого срока, их защита — в разумных пределах.
            Пользователь самостоятельно несёт ответственность за риски, связанные с передачей
            данных. Администрация вправе вносить изменения в Политику без уведомления — согласие
            считается принятым при дальнейшем использовании сервиса.
          </p>
        </div>

        {/* Table of contents — pill chips */}
        <div className="mt-5 flex flex-wrap gap-2">
          {SECTIONS.map((s) => (
            <button
              key={s.num}
              type="button"
              onClick={() => scrollTo(s.num)}
              className="inline-flex items-center gap-1.5 rounded-full bg-violet/10 text-violet px-3 py-1.5 text-[12px] font-semibold border border-violet/15 hover:bg-violet/15 transition-colors"
            >
              <span className="tabular-nums opacity-70">{s.num}.</span>
              <span className="truncate max-w-[200px]">{s.title}</span>
            </button>
          ))}
        </div>

        {/* Sections as rounded-xl cards */}
        <div className="mt-3 space-y-3">
          {SECTIONS.map((s) => (
            <div
              id={`privacy-section-${s.num}`}
              key={s.num}
              className="rounded-xl bg-bg-card p-4 border border-line-card scroll-mt-20"
            >
              <div className="flex items-center gap-3">
                <span className="shrink-0 w-7 h-7 rounded-full bg-violet/10 text-violet grid place-items-center text-[12px] font-bold tabular-nums">
                  {s.num}
                </span>
                <p className="text-[15px] font-semibold text-ink leading-tight">{s.title}</p>
              </div>
              <div className="mt-2.5 text-[13px] text-ink-muted leading-relaxed space-y-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1 [&_ul]:my-1 [&_li]:marker:text-violet">
                {s.body}
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="mt-6 flex items-center justify-center gap-2 text-[13px] font-semibold text-ink">
          <img
            src="/logo.jpg"
            alt="Fly ESIM"
            className="w-5 h-5 rounded-[5px]"
          />
          Fly ESIM
        </div>
        <p className="mt-1 text-center text-[11px] text-ink-soft">
          © 2026 FLY · All rights reserved
        </p>
      </div>
    </Screen>
  );
}

export default Privacy;
