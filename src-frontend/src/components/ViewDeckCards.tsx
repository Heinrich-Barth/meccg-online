import * as React from 'react';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import { Grid, Typography } from '@mui/material';
import Dictionary from './Dictionary';
import FetchCards, { CardData, CardImageMap, FetchCardImages } from "../operations/FetchCards";
import { DeckCardsEntry } from '../application/Types';
import RenderCardPreview, { GetImagePreviewDataByImageUri, ImagePreviewInfo } from './CardZoom';
import { Close, SaveAltOutlined } from '@mui/icons-material';
import { FetchDeckById } from '../operations/FetchDeckLists';

type CardDataMap = {
    [code:string]: CardData;
}

const g_pCardMap:CardDataMap = { };
const g_pImageMap:{[code:string]:{
            image: string;
            ImageNameErrataDC?: string;
        }
    } = { }
        
const renderNotes = function(text:string)
{
    if (text.trim() === "")
        return <></>;

    const res:any = [];
    for (let line of text.split("\n"))
    {
        if (line.startsWith("= "))
            res.push(<h2>{line.substring(2)}</h2>)
        else
            res.push(<p>{line}</p>)
    }

    return (<Grid size={{xs:12}}>{res}</Grid>);
}

const RenderDeckListSectionPart = function(props: { list:DeckCardEntry[], title:string, basekey:string, singleRow?: boolean })
{
    if (props.list.length === 0)
    {
        if (!props.title || props.singleRow)
            return <React.Fragment />;

        return <React.Fragment>
            <h3>{props.title}</h3>
            <ul>
                <li>-</li>
            </ul>
        </React.Fragment>
    }
    
    return <React.Fragment>
        {props.title && (<h3>{props.title} ({props.list.reduce((sum, item) => sum + item.count, 0)})</h3>)}
        <ul>
            {props.list.map((e,i) => <li key={props.basekey + i}>{e.count} {e.code}</li>)}
        </ul>
    </React.Fragment>
}

const RenderDeckListSection = function(props: { list:DeckCardEntry[], title:string, group?:boolean, multiCol?:boolean})
{
    if (props.list.length === 0)
        return <></>;

    const other:DeckCardEntry[] = !props.group ? props.list : [];
    const chars:DeckCardEntry[] = !props.group ? [] : props.list.filter(a => a.type === "Character");
    const res:DeckCardEntry[] = !props.group ? [] : props.list.filter(a => a.type === "Resource");
    const haz:DeckCardEntry[] = !props.group ? [] : props.list.filter(a => a.type === "Hazard");

    if (!props.multiCol)
    {
        return <Grid size={{xs:12, sm:6, md:4, lg:3}}>
            <h2>{props.title}</h2>
            <RenderDeckListSectionPart basekey={props.title+"c"} title="Characters" list={chars} singleRow={true} />
            <RenderDeckListSectionPart basekey={props.title+"r"} title="Resources" list={res} singleRow={true} />
            <RenderDeckListSectionPart basekey={props.title+"h"} title="Hazards" list={haz} singleRow={true} />
            <RenderDeckListSectionPart basekey={props.title+"o"} title="" list={other} singleRow={true} />
        </Grid>
    }
    else
    {
        return <Grid container size={{xs:12, sm:6, md:8, lg:9}} 
        sx={{
            justifyContent: "flex-start",
            alignItems: "flex-start",
            alignContent: "flex-start"
        }}
        >
            <Grid size={{ xs:12 }}>
                <h2>{props.title}</h2>
            </Grid>
            <Grid size={{ xs:12, sm: 4 }} style={{ }}>
                <RenderDeckListSectionPart basekey={props.title+"c"} title="Characters" list={chars} />
            </Grid>
            <Grid size={{ xs:12, sm: 4 }}>
                <RenderDeckListSectionPart basekey={props.title+"r"} title="Resources" list={res} />
            </Grid>
            <Grid size={{ xs:12, sm: 4 }}>
                <RenderDeckListSectionPart basekey={props.title+"h"} title="Hazards" list={haz} />
            </Grid>
            {other.length > 0 && <Grid size={{ xs:12 }}>
                    <RenderDeckListSectionPart basekey={props.title+"o"} title="" list={other} />
                </Grid>
            }
        </Grid>
    }
}

const RenderDeckList = function(props: { pool:DeckCardEntry[], deck:DeckCardEntry[], sideboard:DeckCardEntry[], sites:DeckCardEntry[]})
{
    return <React.Fragment>
        <RenderDeckListSection title="Pool" list={props.pool} group={true} multiCol={false} />
        <RenderDeckListSection title="Deck" list={props.deck} group={true}  multiCol={true} />
        <RenderDeckListSection title="Sideboard" list={props.sideboard} group={true} multiCol={true} />
        <RenderDeckListSection title="Sites" list={props.sites} group={false} multiCol={false} />
    </React.Fragment>

}
const countCards = function(codes:any)
{
    if (!codes)
        return 0;

    let res = 0;
    for (let code in codes)
        res += codes[code];

    return res;
}

const getSortVal = function(type:string, title:string)
{
    if (type === "Resource")
        return "dres" + title;
    return type + title;;
}

const RenderSection = function({ title, codes, images, renderPreview } : { title: string, codes:DeckCardEntry[], images:any, renderPreview:Function } )
{
    if (!codes || !images || Object.keys(codes).length === 0)
        return <React.Fragment />;

    return (<>
        <Grid size={{xs:12}}>
            <h3>{title} ({codes.length})</h3>
        </Grid>
        {codes.map((code, index) => {
            const img = code.image;
            return <Grid size={{xs:12, sm:6, md:2}} key={title + index} className='view-image-container'>
                <img 
                    src={img} 
                    decoding="async" 
                    loading="lazy" 
                    alt={code.code} 
                    onMouseEnter={(e) => renderPreview(GetImagePreviewDataByImageUri(img, e.pageX))}
                    onMouseLeave={() => renderPreview(null) }
                    className='view-image'
                />
                <div className='view-image-count'>{code.count}</div>
            </Grid>
        })}
    </>);
}
const SortSection = function(codes:DeckCardsEntry, cards:CardDataMap):DeckCardEntry[]
{
    if (!codes || Object.keys(codes).length === 0)
        return [];

    function sortCardEntries(a: string, b: string): number {

        const cardA = cards[a];
        const cardB = cards[b];
        if (!cardA || !cardB)
            return a.localeCompare(b);

        return getSortVal(cardA.type, cardA.title).localeCompare(getSortVal(cardB.type, cardB.title));
    }

    return Object.keys(codes).sort((a,b) => sortCardEntries(a,b)).map((card) => {
        const data = cards[card];
        const image = g_pImageMap[card];
        let imageSrc = image?.image ?? "";
        if (image && image.ImageNameErrataDC)
            imageSrc = image.ImageNameErrataDC;
            
        return {
            code: card,
            count: codes[card],
            type: data.type,
            image: imageSrc
        } as DeckCardEntry;
    });
}

type DeckCardEntry = {
    code: string;
    count: number;
    type: "Resource" | "Site" | "Character" | "Hazard";
    image: string;
}

const performDownload = function(text:string)
{
    if (!text)
        return;

    try
    {
        const blob = new Blob([text], { type: "text/plain"});
        const downloadelem = document.createElement("a");
        const url = URL.createObjectURL(blob);
        downloadelem.href = url;
        downloadelem.download = "deck.meccg";
        downloadelem.click();
        downloadelem.remove();
        window.URL.revokeObjectURL(url);
    }
    catch (err)
    {
        console.error(err);
    }
}

export default function ViewDeckCards({ name, imageMap, notes, deck, pool, sideboard, sites, onClose, id }: { imageMap: any, notes:string, deck:DeckCardsEntry, pool:DeckCardsEntry, sideboard:DeckCardsEntry, sites:DeckCardsEntry, onClose: Function, name:string, id:string }) {

    const [, setCardData] = React.useState<CardDataMap>({ });
    const [sectionPool, setSectionPool] = React.useState<DeckCardEntry[]>([]);
    const [secionDeck, setSecionDeck] = React.useState<DeckCardEntry[]>([]);
    const [secionSB, setSecionSB] = React.useState<DeckCardEntry[]>([]);
    const [secionSites, setSecionSites] = React.useState<DeckCardEntry[]>([]);
    const [previewCard, setPreviewCard] = React.useState<ImagePreviewInfo|null>(null);

    const onDownload = function()
    {
        FetchDeckById(id)
            .then(r => r.deck)
            .then(performDownload)
            .catch(console.error);
    }

    React.useEffect(() => {

        if (Object.keys(g_pCardMap).length > 0)
        {
            setCardData(g_pCardMap);
            setSectionPool(SortSection(pool, g_pCardMap));
            setSecionDeck(SortSection(deck, g_pCardMap));
            setSecionSB(SortSection(sideboard, g_pCardMap));
            setSecionSites(SortSection(sites, g_pCardMap));
            return;
        }

        FetchCardImages().then((res:CardImageMap) => {
            for (const code in res.images)
                g_pImageMap[code] = res.images[code];

            return FetchCards();
        }).then(data => {
            data.forEach(card => g_pCardMap[card.code] = card);
            setCardData(g_pCardMap);

            setSectionPool(SortSection(pool, g_pCardMap));
            setSecionDeck(SortSection(deck, g_pCardMap));
            setSecionSB(SortSection(sideboard, g_pCardMap));
            setSecionSites(SortSection(sites, g_pCardMap));
        });
        
    }, [pool, deck, sideboard, sites, setCardData, setSectionPool, setSecionDeck, setSecionSB, setSecionSites])

    if (countCards(imageMap) === 0)
    {
        onClose();
        return <></>;
    }

    return (
        <React.Fragment>
            <Dialog
                fullWidth={true}
                maxWidth={"xl"}
                open={true}
                aria-labelledby="responsive-dialog-title"
            >
                <DialogContent>
                    <RenderCardPreview image={previewCard?.image??""} left={previewCard?.left===true} />
                    <Grid container>
                        <Grid size={{xs:12}}>
                            <h1>{name}</h1>
                        </Grid>
                        <RenderDeckList 
                            deck={secionDeck}
                            pool={sectionPool}
                            sideboard={secionSB}
                            sites={secionSites}
                        />
                        {renderNotes(notes)}

                        <RenderSection images={imageMap} codes={sectionPool} title="Pool" renderPreview={setPreviewCard} />
                        <RenderSection images={imageMap} codes={secionDeck} title="Deck" renderPreview={setPreviewCard} />
                        <RenderSection images={imageMap} codes={secionSB} title="Sideboard" renderPreview={setPreviewCard} />
                        <RenderSection images={imageMap} codes={secionSites} title="Sites" renderPreview={setPreviewCard} />
                    </Grid>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => onDownload()} startIcon={<SaveAltOutlined />} variant='outlined'>
                        Download
                    </Button>
                    <Button onClick={() => onClose()} startIcon={<Close />} variant='contained'>
                        {Dictionary("cancel", "Close")}
                    </Button>
                </DialogActions>
            </Dialog>
        </React.Fragment>
    );
}

