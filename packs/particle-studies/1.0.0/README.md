# Пластика частиц

Световое эхо, точечная петля, шелковая сфера и четыре состояния одного облака частиц.

Самостоятельные реализации I’MON на React и Canvas. Демо работают локально: открой соответствующий HTML-файл в браузере. В React-проекте достаточно одного файла компонента из этой папки и установленного React с поддержкой хуков. Превью и JS-компонент не загружают внешние медиа. Для быстрой сетки каталога в stills/ сохранены кадры собственных демо.

## Световое эхо

Искаженная сетка частиц вращается в синеватой темноте, оставляя вертикальные отголоски света. Длина цикла: 1.92 с.

```jsx
import SignalEcho from './SignalEcho.js';

export default function Example() {
  return (
    <div style={{width: '100%', aspectRatio: '1 / 1'}}>
      <SignalEcho style={{height: '100%'}} />
    </div>
  );
}
```

Для фиксированного кадра передай still={0.62}. Время указывается в секундах.

[Демо](signal-echo.html) · [Digital particle effect design](https://www.pinterest.com/pin/379850549845157766/) · [Страница проекта](https://www.are.na/block/20311231). Публикация Georgi Georgiev. Референс на Are.na №20311231. Автор исходной работы не подтвержден.

## Петля загрузки

Кольцо белых точек меняет глубину, складывается в знак бесконечности и разворачивается обратно. Длина цикла: 1.48 с.

```jsx
import OrbitLoader from './OrbitLoader.js';

export default function Example() {
  return (
    <div style={{width: '100%', aspectRatio: '1 / 1'}}>
      <OrbitLoader style={{height: '100%'}} />
    </div>
  );
}
```

Для фиксированного кадра передай still={0.176}. Время указывается в секундах.

[Демо](orbit-loader.html) · [Infinite Loop Loading Animation](https://www.pinterest.com/pin/1064749536880956766/) · [Страница проекта](https://llllline.com/de/infinite-loop-loading-animation-after-effect-project). Публикация Llllline. Одна анимация из подборки лоадеров, без файлов шаблона.

## Шелковая сфера

На черном фоне два полупрозрачных гребня непрерывно перетекают друг в друга. Длина цикла: 0.54 с.

```jsx
import SilkOrbit from './SilkOrbit.js';

export default function Example() {
  return (
    <div style={{width: '100%', aspectRatio: '1 / 1'}}>
      <SilkOrbit style={{height: '100%'}} />
    </div>
  );
}
```

Для фиксированного кадра передай still={0.13}. Время указывается в секундах.

[Демо](silk-orbit.html) · [Edeux](https://www.pinterest.com/pin/354728908121525089/). Публикация Kylan Luginbuhl. Автор исходной анимации не подтвержден.

## Метаморфозы точек

Живая интерпретация статичного референса: рельеф, профиль, сфера и волна переходят друг в друга. Длина цикла: 14 с.

```jsx
import ParticleMorph from './ParticleMorph.js';

export default function Example() {
  return (
    <div style={{width: '100%', aspectRatio: '1 / 1'}}>
      <ParticleMorph style={{height: '100%'}} />
    </div>
  );
}
```

Для фиксированного кадра передай still={3.75}. Время указывается в секундах. Фазы: рельеф 0.25, профиль 3.75, сфера 7.25, волна 10.75. Скорость задает speed={1}.

[Демо](particle-morph.html) · [Particle Morph](https://www.pinterest.com/pin/600104719136197453/). Статичная подборка с пометкой hc_dsn. Движение и переходы придуманы для этой реализации.

## Условия использования

Демонстрации учитывают системное уменьшение движения. Исходные материалы референсов, коммерческие шаблоны, загрузки из Pinterest и чужой код в коллекцию не включены. Ссылки нужны для атрибуции, а не для работы эффекта. Условия распространения реализации I’MON указаны в LICENSE.txt.
