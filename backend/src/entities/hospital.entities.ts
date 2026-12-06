import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, OneToMany, OneToOne, PrimaryGeneratedColumn, Relation } from 'typeorm';

@Entity()
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  fullName: string;

  @Column({ unique: true })
  email: string;

  @Column({ select: false })
  passwordHash: string;

  @Column({ select: false })
  passwordSalt: string;

  @Column({ type: 'enum', enum: ["admin","receptionist","doctor","lab_tech","billing_clerk"] })
  role: string;

  @Column('varchar', { nullable: true })
  department: string | null;

  @Column('varchar', { nullable: true })
  roomNumber: string | null;

  @Column('decimal', { precision: 12, scale: 2, default: 2000 })
  consultationFee: string;

  @Column({ default: 'on_duty' })
  dutyStatus: string;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @OneToMany(() => Visit, visit => visit.doctor)
  visits: Visit[];
}

@Entity()
export class Patient {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  mrnNumber: string;

  @Column()
  fullName: string;

  @Column('integer')
  age: number;

  @Column()
  gender: string;

  @Column()
  phone: string;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @OneToMany(() => Visit, visit => visit.patient)
  visits: Visit[];
}

@Entity()
export class Visit {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  tokenNumber: string;

  @Column({ unique: true })
  trackingToken: string;

  @Column({ type: 'enum', enum: ["emergency","priority","appointment","walk_in"], default: 'walk_in' })
  priority: string;

  @Column({ type: 'enum', enum: ["scheduled","waiting_opd","in_consultation","waiting_diagnostics","results_ready","pending_billing","discharged","cancelled"], default: 'waiting_opd' })
  currentStage: string;

  @Column('timestamptz', { nullable: true })
  appointmentSlot: Date | null;

  @Column('text', { nullable: true })
  clinicalNotes: string | null;

  @Column('text', { nullable: true })
  prescription: string | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @Column('timestamptz', { nullable: true })
  checkedInAt: Date | null;

  @Column('timestamptz', { nullable: true })
  calledAt: Date | null;

  @Column('timestamptz', { nullable: true })
  consultationStartedAt: Date | null;

  @Column('timestamptz', { nullable: true })
  consultationCompletedAt: Date | null;

  @Column('integer', { default: 0 })
  totalConsultationMinutes: number;

  @Column('timestamptz', { nullable: true })
  dischargedAt: Date | null;

  @ManyToOne(() => Patient, { eager: true, nullable: false })
  patient: Patient;

  @ManyToOne(() => User, { eager: true, nullable: false })
  doctor: User;

  @OneToMany(() => DiagnosticOrder, order => order.visit, { eager: true })
  diagnosticOrders: DiagnosticOrder[];

  @OneToOne(() => Invoice, invoice => invoice.visit, { eager: true })
  invoice: Relation<Invoice> | null;
}

@Entity()
export class DiagnosticOrder {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  testName: string;

  @Column()
  category: string;

  @Column('decimal', { precision: 12, scale: 2 })
  price: string;

  @Column({ default: 'ordered' })
  status: string;

  @Column('text', { nullable: true })
  reportText: string | null;

  @CreateDateColumn({ type: 'timestamptz' })
  orderedAt: Date;

  @Column('timestamptz', { nullable: true })
  sampleCollectedAt: Date | null;

  @Column('timestamptz', { nullable: true })
  completedAt: Date | null;

  @ManyToOne(() => Visit, visit => visit.diagnosticOrders, { nullable: false, onDelete: 'CASCADE' })
  visit: Relation<Visit>;
}

@Entity()
export class Invoice {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  invoiceNumber: string;

  @Column('jsonb', { default: [] })
  items: { description: string; amount: number }[];

  @Column('decimal', { precision: 12, scale: 2 })
  subtotal: string;

  @Column('decimal', { precision: 12, scale: 2, default: 0 })
  discount: string;

  @Column('decimal', { precision: 12, scale: 2 })
  totalAmount: string;

  @Column({ default: 'unpaid' })
  paymentStatus: string;

  @Column('varchar', { nullable: true })
  paymentMethod: string | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @Column('timestamptz', { nullable: true })
  paidAt: Date | null;

  @OneToOne(() => Visit, visit => visit.invoice, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn()
  visit: Relation<Visit>;
}
