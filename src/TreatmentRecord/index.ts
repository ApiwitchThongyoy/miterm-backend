import { Hono } from 'hono'
import * as z from 'zod'
import { zValidator } from '@hono/zod-validator'
import db from '../db/index.js'
const treatmentrecordRoutes = new Hono()

type TreatmentRecord = {
    TreatmentID : number
    Date : string
    Notes : string
    Cost : string
    DoctorName : string
}
treatmentrecordRoutes.get('/', (c) => {
    let sql = 'SELECT * FROM treatmentRecords'
    let stmt = db.prepare<[],TreatmentRecord>(sql)
    let treatmentRecords : TreatmentRecord[] = stmt.all()

    return c.json({message: 'List of treatmentRecords',data: treatmentRecords})
})

treatmentrecordRoutes.get('/:TreatmentID', (c) => {
    const { TreatmentID } = c.req.param()
    let sql = 'SELECT * FROM treatmentRecords WHERE TreatmentID = @TreatmentID'
    let stmt = db.prepare<{TreatmentID : string},TreatmentRecord>(sql)
    let treatmentRecord  = stmt.get({TreatmentID : TreatmentID})

    if (!treatmentRecord) {
        return c.json({message: `TreatmentRecord not found`},404)
    }
    return c.json({
        message: `TreatmentRecord details for TreatmentID : ${TreatmentID}`,
        data: treatmentRecord
    })
})

const createTreatmentRecordSchema = z.object({
    Date: z.string("กรุณากรอกวันที่")
        .min(5,"วันที่ต้องมีความยาวอย่างน้อย 5 ตัวอักษร"),
    Notes: z.string("กรุณากรอกหมายเหตุ").trim().min(1, ''),
    Cost: z.string("กรุณากรอกค่าใช้จ่าย").trim().min(1,),
    DoctorName: z.string("กรุณากรอกชื่อหมอ").optional(),
})

treatmentrecordRoutes.post('/',
    zValidator('json', createTreatmentRecordSchema,(result,c)=>{
        if (!result.success) {
            const error = result.error.issues.map((err) => err.message)
            return c.json({message: 'Validation Failed',
                error : result.error.issues }, 400)
        }
    }),
    async (c) => {
    const body = await c.req.json<TreatmentRecord>()
    let sql = `INSERT INTO treatmentRecords
        (Date, Notes, Cost, DoctorName)
        VALUES(@Date, @Notes, @Cost, @DoctorName);
    `
    let stmt = db.prepare<Omit<TreatmentRecord,'TreatmentID'>,TreatmentRecord>(sql)
    let result = stmt.run(body)

    if (result.changes === 0) {
        return c.json({ message: 'treatmentRecords not created' },500)
    }
    let lastRowid = result.lastInsertRowid as number

    let sql2 = `SELECT * FROM treatmentRecords WHERE TreatmentID = ?`
    let stmt2 = db.prepare<[number],TreatmentRecord>(sql2)
    let newTreatmentRecord  = stmt2.get(lastRowid)
    return c.json({ message: 'TreatmentRecord created',data: newTreatmentRecord } ,201)
})


const updateTreatmentRecordSchema = z.object({
    Date: z.string().min(5).optional(),
    Notes: z.string().min(1).optional(),
    Cost: z.string().min(1).optional(),
    DoctorName: z.string().optional(),
})
treatmentrecordRoutes.put('/:TreatmentID',
    zValidator('json', updateTreatmentRecordSchema),async (c) => {
    const { TreatmentID } = c.req.param()
    const body = await c.req.json()
    
    if (Object.keys(body).length === 0) {
        return c.json({ message: 'No fields to update' }, 400)
    }
    const exists = db.prepare('SELECT * FROM treatmentRecords WHERE TreatmentID = ?').get(TreatmentID)
    if (!exists) return c.json({ message: 'treatmentRecords not found' }, 404)

    const sql = `
        UPDATE treatmentRecords SET
            Date = COALESCE(@Date, Date),
            Notes = COALESCE(@Notes, Notes),
            Cost = COALESCE(@Cost, Cost),
            DoctorName = COALESCE(@DoctorName, DoctorName)
        WHERE TreatmentID = @TreatmentID
    `
    const stmt = db.prepare(sql)
    stmt.run({ ...body, TreatmentID })

    const updated = db.prepare('SELECT * FROM treatmentRecords WHERE TreatmentID = ?').get(TreatmentID)

    return c.json({ message: 'treatmentRecords updated', data: updated })
    }
)

treatmentrecordRoutes.delete('/:TreatmentID', (c) => {
    const { TreatmentID } = c.req.param()

    const stmt = db.prepare('DELETE FROM treatmentRecords WHERE TreatmentID = ?')
    const result = stmt.run(TreatmentID)

    if (result.changes === 0) {
    return c.json({ message: 'TreatmentRecord not found' }, 404)
    }

    return c.json({ message: 'TreatmentRecord deleted', TreatmentID })
})

export default treatmentrecordRoutes